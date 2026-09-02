using CableDatabase;
using CableDatabase.Models;
using McMaster.Extensions.CommandLineUtils;
using Microsoft.EntityFrameworkCore;

namespace CableMigrate;

internal static class Program
{
    public static int Main(string[] args)
    {
        var app = new CommandLineApplication
        {
            Name = "CableMigrate",
            Description = "Apply Entity Framework Core migrations to the PostgreSQL database."
        };
        app.HelpOption("-h|--help");

        var connectionOption = app.Option<string>(
            "-c|--connectionString",
            "Database connection string (optional; defaults to CableApi/appsettings.json).",
            CommandOptionType.SingleValue);

        app.OnExecute(() =>
        {
            try
            {
                using var context = CreateDbContext(connectionOption.Value());
                context.Database.Migrate();
                Console.WriteLine("Database migrated successfully.");
                return 0;
            }
            catch (Exception ex)
            {
                throw new InvalidOperationException("Failed to apply migrations.", ex);
            }
        });

        return app.Execute(args);
    }

    private static CableDbContext CreateDbContext(string? connectionStringOverride)
    {
        if (!string.IsNullOrWhiteSpace(connectionStringOverride))
        {
            var optionsBuilder = new DbContextOptionsBuilder<CableDbContext>();
            optionsBuilder.UseNpgsql(connectionStringOverride, npgsql =>
                npgsql.MigrationsAssembly(typeof(CableDbContext).Assembly.GetName().Name));
            return new CableDbContext(optionsBuilder.Options);
        }

        return new CableDbContextFactory().CreateDbContext([]);
    }
}
