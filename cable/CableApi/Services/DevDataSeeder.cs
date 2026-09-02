using CableApi.Auth;
using CableDatabase.Models;
using Microsoft.EntityFrameworkCore;

namespace CableApi.Services;

public class DevDataSeeder(
    CableDbContext db,
    IWebHostEnvironment environment,
    IConfiguration configuration,
    ILogger<DevDataSeeder> logger)
{
    public async Task SeedAsync(CancellationToken cancellationToken = default)
    {
        if (!environment.IsDevelopment())
            return;

        await SeedAdminUserAsync(cancellationToken);
        await SeedMercuryServiceAccountAsync(cancellationToken);
        await SeedCommunityUserAsync(cancellationToken);
        await SeedCommunityUserTwoAsync(cancellationToken);
    }

    private async Task SeedAdminUserAsync(CancellationToken cancellationToken)
    {
        const string adminEmail = "admin@chattlivemusic.local";
        if (await db.Users.AnyAsync(u => u.Email == adminEmail, cancellationToken))
            return;

        var password = configuration["Admin:SeedPassword"] ?? "ChangeMeDev123!";
        var scopes = string.Join(',', CableScopes.AdminDefaults);
        db.Users.Add(new Users
        {
            Email = adminEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
            Role = UserRole.Admin,
            Scopes = scopes,
            IsActive = true
        });
        await db.SaveChangesAsync(cancellationToken);
        logger.LogInformation("Seeded dev admin user {Email}. Set Admin:SeedPassword to override default password.", adminEmail);
    }

    private async Task SeedMercuryServiceAccountAsync(CancellationToken cancellationToken)
    {
        const string serviceEmail = "mercury-service@chattlivemusic.local";
        var configuredPassword = configuration["Mercury:SeedPassword"];
        var password = configuredPassword ?? Guid.NewGuid().ToString("N");

        var existing = await db.Users.FirstOrDefaultAsync(u => u.Email == serviceEmail, cancellationToken);
        if (existing != null)
        {
            if (configuredPassword != null)
            {
                existing.PasswordHash = BCrypt.Net.BCrypt.HashPassword(configuredPassword);
                await db.SaveChangesAsync(cancellationToken);
                logger.LogInformation("Updated Mercury service account password from Mercury:SeedPassword (dev).");
            }
            return;
        }

        var scopes = string.Join(',', CableScopes.MercuryServiceAccountDefaults);
        db.Users.Add(new Users
        {
            Email = serviceEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
            Role = UserRole.ServiceAccount,
            Scopes = scopes,
            IsActive = true
        });
        await db.SaveChangesAsync(cancellationToken);
        logger.LogInformation(
            "Seeded Mercury service account {Email}. Password from Mercury:SeedPassword or generated once — store in Infisical.",
            serviceEmail);
    }

    private async Task SeedCommunityUserAsync(CancellationToken cancellationToken)
    {
        const string email = "demo@chattlivemusic.local";
        var configuredPassword = configuration["Community:SeedPassword"] ?? "CommunityDev123!";
        var existing = await db.Users.FirstOrDefaultAsync(u => u.Email == email, cancellationToken);
        if (existing != null)
        {
            existing.PasswordHash = BCrypt.Net.BCrypt.HashPassword(configuredPassword);
            existing.DisplayName = "Demo User";
            await db.SaveChangesAsync(cancellationToken);
            return;
        }

        db.Users.Add(new Users
        {
            Email = email,
            DisplayName = "Demo User",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(configuredPassword),
            Role = UserRole.User,
            IsActive = true
        });
        await db.SaveChangesAsync(cancellationToken);
        logger.LogInformation("Seeded dev community user {Email}.", email);
    }

    private async Task SeedCommunityUserTwoAsync(CancellationToken cancellationToken)
    {
        const string email = "demo2@chattlivemusic.local";
        var configuredPassword = configuration["Community:SeedPassword"] ?? "CommunityDev123!";
        var existing = await db.Users.FirstOrDefaultAsync(u => u.Email == email, cancellationToken);
        if (existing != null)
        {
            existing.PasswordHash = BCrypt.Net.BCrypt.HashPassword(configuredPassword);
            existing.DisplayName = "Demo User Two";
            await db.SaveChangesAsync(cancellationToken);
            return;
        }

        db.Users.Add(new Users
        {
            Email = email,
            DisplayName = "Demo User Two",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(configuredPassword),
            Role = UserRole.User,
            IsActive = true
        });
        await db.SaveChangesAsync(cancellationToken);
        logger.LogInformation("Seeded dev community user {Email}.", email);
    }
}
