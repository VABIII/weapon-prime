using CableDatabase.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;

namespace CableDatabase;

public class CableDbContextFactory : IDesignTimeDbContextFactory<CableDbContext>
{
    public CableDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__DefaultConnection")
            ?? Environment.GetEnvironmentVariable("DATABASE_URL");

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            var cableAppDir = FindCableProjectDirectory();
            if (cableAppDir != null)
            {
                var configuration = new ConfigurationBuilder()
                    .SetBasePath(cableAppDir)
                    .AddJsonFile("appsettings.json", optional: true)
                    .AddJsonFile("appsettings.Development.json", optional: true)
                    .Build();
                connectionString = configuration.GetConnectionString("DefaultConnection");
            }
        }

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "No connection string found. Set ConnectionStrings__DefaultConnection, DATABASE_URL, " +
                "or ensure CableApi/appsettings.json exists with ConnectionStrings:DefaultConnection.");
        }

        var optionsBuilder = new DbContextOptionsBuilder<CableDbContext>();
        optionsBuilder.UseNpgsql(connectionString, npgsql =>
            npgsql.MigrationsAssembly(typeof(CableDbContext).Assembly.GetName().Name));
        return new CableDbContext(optionsBuilder.Options);
    }

    private static string? FindCableProjectDirectory()
    {
        for (var dir = new DirectoryInfo(Directory.GetCurrentDirectory()); dir != null; dir = dir.Parent)
        {
            var appsettings = Path.Combine(dir.FullName, "CableApi", "appsettings.json");
            if (File.Exists(appsettings))
                return Path.Combine(dir.FullName, "CableApi");
        }

        return null;
    }
}
