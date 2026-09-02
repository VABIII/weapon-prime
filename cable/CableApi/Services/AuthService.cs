using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using CableApi.Auth;
using CableDatabase.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;

namespace CableApi.Services;

public class AuthService(
    CableDbContext db,
    IOptions<JwtOptions> jwtOptions,
    ILogger<AuthService> logger)
{
    private readonly JwtOptions _jwt = jwtOptions.Value;

    public async Task<(Users User, string AccessToken, string RefreshToken)?> LoginAsync(
        string email,
        string password,
        CancellationToken cancellationToken = default)
    {
        var normalizedEmail = email.Trim().ToLowerInvariant();
        var user = await db.Users
            .FirstOrDefaultAsync(u => u.Email == normalizedEmail && u.IsActive, cancellationToken);
        if (user == null || !BCrypt.Net.BCrypt.Verify(password, user.PasswordHash))
            return null;

        return await IssueTokensAsync(user, cancellationToken);
    }

    public async Task<(Users User, string AccessToken, string RefreshToken)?> RefreshAsync(
        string refreshToken,
        CancellationToken cancellationToken = default)
    {
        var hash = HashToken(refreshToken);
        var stored = await db.RefreshTokens
            .Include(r => r.User)
            .FirstOrDefaultAsync(r => r.TokenHash == hash, cancellationToken);
        if (stored == null || stored.RevokedAt != null || stored.ExpiresAt <= DateTime.UtcNow || !stored.User.IsActive)
            return null;

        stored.RevokedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return await IssueTokensAsync(stored.User, cancellationToken);
    }

    public async Task<bool> LogoutAsync(string refreshToken, CancellationToken cancellationToken = default)
    {
        var hash = HashToken(refreshToken);
        var stored = await db.RefreshTokens
            .FirstOrDefaultAsync(r => r.TokenHash == hash, cancellationToken);
        if (stored == null)
            return false;

        stored.RevokedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<(Users User, string AccessToken, string RefreshToken)> IssueTokensAsync(
        Users user,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_jwt.SigningKey))
            throw new InvalidOperationException("Jwt:SigningKey is not configured.");

        var accessToken = CreateAccessToken(user);
        var refreshPlain = GenerateRefreshTokenPlaintext();
        var refreshEntity = new RefreshTokens
        {
            UserId = user.UserId,
            TokenHash = HashToken(refreshPlain),
            ExpiresAt = DateTime.UtcNow.AddDays(_jwt.RefreshTokenDays)
        };
        db.RefreshTokens.Add(refreshEntity);
        await db.SaveChangesAsync(cancellationToken);
        return (user, accessToken, refreshPlain);
    }

    private string CreateAccessToken(Users user)
    {
        var scopes = ResolveScopes(user);
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.UserId.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(ClaimTypes.Role, user.Role.ToString()),
            new("scope", string.Join(' ', scopes))
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwt.SigningKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer: _jwt.Issuer,
            audience: _jwt.Audience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(_jwt.AccessTokenMinutes),
            signingCredentials: creds);
        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public static IReadOnlyList<string> ResolveScopes(Users user)
    {
        if (!string.IsNullOrWhiteSpace(user.Scopes))
        {
            return user.Scopes
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .ToList();
        }

        return user.Role switch
        {
            UserRole.Admin => CableScopes.AdminDefaults,
            UserRole.ServiceAccount => CableScopes.MercuryServiceAccountDefaults,
            UserRole.User => CableScopes.CommunityUserDefaults,
            _ => []
        };
    }

    public static bool UserHasScope(ClaimsPrincipal principal, string requiredScope)
    {
        var scopeClaim = principal.FindFirst("scope")?.Value;
        if (string.IsNullOrWhiteSpace(scopeClaim))
            return false;
        return scopeClaim.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Contains(requiredScope, StringComparer.Ordinal);
    }

    private static string GenerateRefreshTokenPlaintext()
    {
        var bytes = RandomNumberGenerator.GetBytes(64);
        return Convert.ToBase64String(bytes);
    }

    public static string HashToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token))).ToLowerInvariant();
}
