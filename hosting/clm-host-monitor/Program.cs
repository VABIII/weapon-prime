using System.Diagnostics;
using System.Net;
using System.Text.Json;
using ClmHostMonitor;

var config = LoadConfig();
Directory.CreateDirectory(config.HealthDataPath);

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.UseUrls(config.HttpListenUrl);
var app = builder.Build();

app.MapGet("/", () => Results.Redirect("/health"));
app.MapGet("/health", async (HttpContext ctx) =>
{
    var report = await RunChecksAsync(config);
    var json = JsonSerializer.Serialize(report, MonitorJson.Options);
    await File.WriteAllTextAsync(Path.Combine(config.HealthDataPath, "latest.json"), json);
    await File.WriteAllTextAsync(Path.Combine(config.HealthDataPath, $"report_{DateTime.UtcNow:yyyyMMdd_HHmmss}.json"), json);

    ctx.Response.ContentType = "application/json";
    if (!report.Healthy) ctx.Response.StatusCode = 503;
    await ctx.Response.WriteAsync(json);
});

app.MapGet("/health/ui", async () =>
{
    var path = Path.Combine(config.HealthDataPath, "latest.json");
    if (!File.Exists(path)) return Results.Text("<h1>No report yet</h1>", "text/html");
    var report = JsonSerializer.Deserialize<HealthReport>(await File.ReadAllTextAsync(path), MonitorJson.Options)!;
    return Results.Content(RenderHtml(report), "text/html");
});

_ = Task.Run(async () =>
{
    while (true)
    {
        try
        {
            var report = await RunChecksAsync(config);
            var json = JsonSerializer.Serialize(report, MonitorJson.Options);
            await File.WriteAllTextAsync(Path.Combine(config.HealthDataPath, "latest.json"), json);
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine($"Background check failed: {ex.Message}");
        }
        await Task.Delay(TimeSpan.FromSeconds(config.CheckIntervalSeconds));
    }
});

Console.WriteLine($"CLM Host Monitor listening on {config.HttpListenUrl}");
await app.RunAsync();

static MonitorConfig LoadConfig()
{
    var defaults = new MonitorConfig();
    var path = Path.Combine(AppContext.BaseDirectory, "appsettings.json");
    if (!File.Exists(path)) return defaults;
    using var doc = JsonDocument.Parse(File.ReadAllText(path));
    if (!doc.RootElement.TryGetProperty("ClmHostMonitor", out var section)) return defaults;
    return section.Deserialize<MonitorConfig>(MonitorJson.Options) ?? defaults;
}

static async Task<HealthReport> RunChecksAsync(MonitorConfig config)
{
    var checks = new List<CheckResult>();
    checks.AddRange(CheckMounts(config.MountPaths));
    checks.Add(await CheckCableHealthAsync(config.CableHealthUrl));
    checks.Add(CheckSyncStatus(config.SyncStatusFile, config.MaxSyncAgeMinutes));
    checks.Add(CheckResticRepo(config.ResticRepository));
    checks.AddRange(CheckDockerContainers(config.DockerContainers));
    checks.Add(CheckRaidCli());

    var healthy = checks.All(c => c.Status != CheckStatus.Fail);
    return new HealthReport(DateTime.UtcNow, healthy, checks);
}

static IEnumerable<CheckResult> CheckMounts(IEnumerable<string> paths)
{
    foreach (var path in paths)
    {
        if (!Directory.Exists(path))
        {
            yield return new CheckResult($"mount:{path}", CheckStatus.Warn, "Path missing");
            continue;
        }
        var drive = Path.GetPathRoot(path) ?? path;
        var di = new DriveInfo(drive);
        var freeGb = di.AvailableFreeSpace / (1024.0 * 1024 * 1024);
        var totalGb = di.TotalSize / (1024.0 * 1024 * 1024);
        var pct = (1 - di.AvailableFreeSpace / (double)di.TotalSize) * 100;
        var status = pct > 90 ? CheckStatus.Fail : pct > 80 ? CheckStatus.Warn : CheckStatus.Pass;
        yield return new CheckResult($"mount:{path}", status, $"{freeGb:F1} GB free of {totalGb:F1} GB ({pct:F0}% used)");
    }
}

static async Task<CheckResult> CheckCableHealthAsync(string url)
{
    try
    {
        using var client = new HttpClient { Timeout = TimeSpan.FromSeconds(5) };
        var response = await client.GetAsync(url);
        return response.IsSuccessStatusCode
            ? new CheckResult("cable-api", CheckStatus.Pass, $"HTTP {(int)response.StatusCode}")
            : new CheckResult("cable-api", CheckStatus.Fail, $"HTTP {(int)response.StatusCode}");
    }
    catch (Exception ex)
    {
        return new CheckResult("cable-api", CheckStatus.Warn, $"Unreachable: {ex.Message}");
    }
}

static CheckResult CheckSyncStatus(string syncFile, int maxAgeMinutes)
{
    if (!File.Exists(syncFile))
        return new CheckResult("mirror-sync", CheckStatus.Warn, "last_sync.json missing");
    try
    {
        var doc = JsonDocument.Parse(File.ReadAllText(syncFile));
        var completed = doc.RootElement.GetProperty("completedAt").GetString();
        if (!DateTime.TryParse(completed, out var completedAt))
            return new CheckResult("mirror-sync", CheckStatus.Warn, "Invalid completedAt");
        var age = DateTime.UtcNow - completedAt.ToUniversalTime();
        var success = doc.RootElement.GetProperty("success").GetBoolean();
        var status = !success ? CheckStatus.Fail : age.TotalMinutes > maxAgeMinutes ? CheckStatus.Warn : CheckStatus.Pass;
        return new CheckResult("mirror-sync", status, $"Last sync {age.TotalMinutes:F0} min ago; success={success}");
    }
    catch (Exception ex)
    {
        return new CheckResult("mirror-sync", CheckStatus.Fail, ex.Message);
    }
}

static CheckResult CheckResticRepo(string repoPath)
{
    if (!Directory.Exists(repoPath))
        return new CheckResult("restic-backup", CheckStatus.Warn, "Repository path missing");
    var newest = Directory.EnumerateFiles(repoPath, "*", SearchOption.AllDirectories)
        .Select(f => new FileInfo(f))
        .OrderByDescending(f => f.LastWriteTimeUtc)
        .FirstOrDefault();
    if (newest == null)
        return new CheckResult("restic-backup", CheckStatus.Warn, "No backup files found");
    var age = DateTime.UtcNow - newest.LastWriteTimeUtc;
    var status = age.TotalHours > 48 ? CheckStatus.Warn : CheckStatus.Pass;
    return new CheckResult("restic-backup", status, $"Newest file {age.TotalHours:F0}h old");
}

static IEnumerable<CheckResult> CheckDockerContainers(IEnumerable<string> names)
{
    foreach (var name in names)
    {
        var (exit, output) = RunProcess("docker", $"inspect -f \"{{{{.State.Status}}}}\" {name}");
        if (exit != 0)
        {
            yield return new CheckResult($"docker:{name}", CheckStatus.Warn, "Not found or docker unavailable");
            continue;
        }
        var status = output.Trim() == "running" ? CheckStatus.Pass : CheckStatus.Fail;
        yield return new CheckResult($"docker:{name}", status, output.Trim());
    }
}

static CheckResult CheckRaidCli()
{
    foreach (var (cmd, args) in new[] { ("perccli", "/c0 show"), ("storcli64", "/c0 show") })
    {
        var (exit, output) = RunProcess("which", cmd);
        if (exit != 0) continue;
        (exit, output) = RunProcess(cmd, args);
        if (exit == 0)
            return new CheckResult("raid-controller", CheckStatus.Pass, $"{cmd} OK");
        return new CheckResult("raid-controller", CheckStatus.Warn, $"{cmd} exit {exit}");
    }
    return new CheckResult("raid-controller", CheckStatus.Warn, "perccli/storcli not installed");
}

static (int exitCode, string output) RunProcess(string fileName, string arguments)
{
    try
    {
        using var process = new Process
        {
            StartInfo = new ProcessStartInfo
            {
                FileName = fileName,
                Arguments = arguments,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true
            }
        };
        process.Start();
        var output = process.StandardOutput.ReadToEnd() + process.StandardError.ReadToEnd();
        process.WaitForExit(15000);
        return (process.ExitCode, output);
    }
    catch (Exception ex)
    {
        return (-1, ex.Message);
    }
}

static string RenderHtml(HealthReport report)
{
    var rows = string.Join("", report.Checks.Select(c =>
        "<tr><td>" + WebUtility.HtmlEncode(c.Name) + "</td><td>" + c.Status + "</td><td>" + WebUtility.HtmlEncode(c.Detail) + "</td></tr>"));
    return "<!DOCTYPE html><html><head><title>CLM Host Monitor</title></head><body>"
        + "<h1>CLM Host Monitor</h1><p>Healthy: " + report.Healthy + " | " + report.TimestampUtc.ToString("u") + "</p>"
        + "<table border=\"1\" cellpadding=\"6\"><tr><th>Check</th><th>Status</th><th>Detail</th></tr>" + rows + "</table>"
        + "<p><a href=\"/health\">JSON</a></p></body></html>";
}
