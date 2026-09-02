using System.Threading.RateLimiting;
using System.Text;
using CableApi.Auth;
using CableApi.Authorization;
using CableApi.Filters;
using CableApi.Services;
using CableDatabase.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Newtonsoft.Json;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection(JwtOptions.SectionName));
builder.Services.Configure<MinioOptions>(builder.Configuration.GetSection(MinioOptions.SectionName));
builder.Services.Configure<CableOptions>(builder.Configuration.GetSection(CableOptions.SectionName));

builder.Services.AddDbContext<CableDbContext>(opts =>
{
    var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
    opts.UseNpgsql(connectionString, npgsql =>
        npgsql.MigrationsAssembly(typeof(CableDbContext).Assembly.GetName().Name));
});

var jwtOptions = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>() ?? new JwtOptions();
if (!string.IsNullOrWhiteSpace(jwtOptions.SigningKey))
{
    builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
        .AddJwtBearer(options =>
        {
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = jwtOptions.Issuer,
                ValidAudience = jwtOptions.Audience,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.SigningKey))
            };
        });
}

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy(CablePolicies.IngestWrite, p => p.Requirements.Add(new ScopeRequirement(CableScopes.IngestWrite)));
    options.AddPolicy(CablePolicies.VenuesAutomationWrite, p => p.Requirements.Add(new ScopeRequirement(CableScopes.VenuesAutomationWrite)));
    options.AddPolicy(CablePolicies.OpsRead, p => p.Requirements.Add(new ScopeRequirement(CableScopes.OpsRead)));
    options.AddPolicy(CablePolicies.MediaUpload, p => p.Requirements.Add(new ScopeRequirement(CableScopes.MediaUpload)));
    options.AddPolicy(CablePolicies.BoardsWrite, p => p.Requirements.Add(new ScopeRequirement(CableScopes.BoardsWrite)));
    options.AddPolicy(CablePolicies.DmRead, p => p.Requirements.Add(new ScopeRequirement(CableScopes.DmRead)));
    options.AddPolicy(CablePolicies.DmWrite, p => p.Requirements.Add(new ScopeRequirement(CableScopes.DmWrite)));
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("anonymous-read", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                Window = TimeSpan.FromMinutes(1),
                PermitLimit = 100
            }));
    options.AddPolicy("authenticated-write", context =>
    {
        var partition = context.User.FindFirst("sub")?.Value
                        ?? context.Connection.RemoteIpAddress?.ToString()
                        ?? "unknown";
        return RateLimitPartition.GetFixedWindowLimiter(
            partition,
            _ => new FixedWindowRateLimiterOptions
            {
                Window = TimeSpan.FromHours(1),
                PermitLimit = 30
            });
    });
    options.AddPolicy("authenticated-read", context =>
    {
        var partition = context.User.FindFirst("sub")?.Value
                        ?? context.Connection.RemoteIpAddress?.ToString()
                        ?? "unknown";
        return RateLimitPartition.GetFixedWindowLimiter(
            partition,
            _ => new FixedWindowRateLimiterOptions
            {
                Window = TimeSpan.FromMinutes(1),
                PermitLimit = 120
            });
    });
});
builder.Services.AddSingleton<IAuthorizationHandler, ScopeAuthorizationHandler>();

builder.Services.AddScoped<MediaReadService>();
builder.Services.AddSingleton<UserMediaUrlBuilder>();
builder.Services.AddScoped<DmService>();
builder.Services.AddScoped<BoardService>();
builder.Services.AddScoped<ModerationService>();
builder.Services.AddScoped<CableReadService>();
builder.Services.AddScoped<EventIngestService>();
builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<DevDataSeeder>();
builder.Services.AddScoped<RequireIngestAuthorizationFilter>();
builder.Services.AddSingleton<IMediaStorageService, MinioStorageService>();

builder.Services.AddControllers()
    .AddNewtonsoftJson(x =>
    {
        x.SerializerSettings.ReferenceLoopHandling = ReferenceLoopHandling.Ignore;
    });

builder.Services.AddCors(opts =>
{
    opts.AddPolicy("AllowAll", b =>
        b.AllowAnyHeader().AllowAnyOrigin().AllowAnyMethod());
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var seeder = scope.ServiceProvider.GetRequiredService<DevDataSeeder>();
    await seeder.SeedAsync();
    var media = scope.ServiceProvider.GetRequiredService<IMediaStorageService>();
    await media.EnsureBucketsAsync();
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowAll");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
