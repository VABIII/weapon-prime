namespace CableApi.Contracts;

public class LoginRequestDto
{
    public required string Email { get; set; }
    public required string Password { get; set; }
}

public class RefreshRequestDto
{
    public required string RefreshToken { get; set; }
}

public class AuthTokenResponseDto
{
    public required string AccessToken { get; set; }
    public required string RefreshToken { get; set; }
    public int ExpiresInMinutes { get; set; }
    public required string Email { get; set; }
    public required string Role { get; set; }
}
