using System.Security.Cryptography;
using System.Text;
using CableApi.Auth;
using Microsoft.Extensions.Options;

namespace CableApi.Services;

public class UserMediaUrlBuilder(IOptions<CableOptions> cableOptions, IOptions<JwtOptions> jwtOptions)
{
    private readonly CableOptions _cable = cableOptions.Value;
    private readonly JwtOptions _jwt = jwtOptions.Value;

    public string BoardMediaUrl(Guid mediaId) =>
        $"{_cable.PublicBaseUrl.TrimEnd('/')}/api/media/{mediaId}";

    public string MessageMediaUrl(Guid mediaId)
    {
        var sig = SignMediaId(mediaId);
        return $"{_cable.PublicBaseUrl.TrimEnd('/')}/api/media/{mediaId}?sig={sig}";
    }

    public bool ValidateMessageMediaSig(Guid mediaId, string? sig) =>
        !string.IsNullOrEmpty(sig) &&
        sig.Length == 32 &&
        string.Equals(SignMediaId(mediaId), sig, StringComparison.OrdinalIgnoreCase);

    private string SignMediaId(Guid mediaId)
    {
        var key = Encoding.UTF8.GetBytes(_jwt.SigningKey);
        using var hmac = new HMACSHA256(key);
        var hash = hmac.ComputeHash(mediaId.ToByteArray());
        return Convert.ToHexString(hash)[..32].ToLowerInvariant();
    }
}
