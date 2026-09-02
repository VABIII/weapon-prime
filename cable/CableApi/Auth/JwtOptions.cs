namespace CableApi.Auth;

public class JwtOptions
{
    public const string SectionName = "Jwt";

    public string SigningKey { get; set; } = "";

    public string Issuer { get; set; } = "cable";

    public string Audience { get; set; } = "cable-clients";

    public int AccessTokenMinutes { get; set; } = 60;

    public int RefreshTokenDays { get; set; } = 14;
}
