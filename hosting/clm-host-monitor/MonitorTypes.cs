using System.Text.Json;
using System.Text.Json.Serialization;

namespace ClmHostMonitor;

internal static class MonitorJson
{
    internal static readonly JsonSerializerOptions Options = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new JsonStringEnumConverter() }
    };
}

internal enum CheckStatus { Pass, Warn, Fail }

internal record CheckResult(string Name, CheckStatus Status, string Detail);

internal record HealthReport(DateTime TimestampUtc, bool Healthy, IReadOnlyList<CheckResult> Checks);

internal class MonitorConfig
{
    public string HealthDataPath { get; set; } = "/srv/clm/health";
    public string SyncStatusFile { get; set; } = "/srv/clm/mirror/last_sync.json";
    public string ResticRepository { get; set; } = "/srv/clm/backups/restic";
    public string CableHealthUrl { get; set; } = "http://localhost:5265/health";
    public string HttpListenUrl { get; set; } = "http://0.0.0.0:5080";
    public int CheckIntervalSeconds { get; set; } = 60;
    public string[] MountPaths { get; set; } = [];
    public string[] DockerContainers { get; set; } = [];
    public int MaxSyncAgeMinutes { get; set; } = 30;
}
