namespace CableApi.Auth;

public class CableOptions
{
    public const string SectionName = "Cable";

    public string IngestApiKey { get; set; } = "";

    /// <summary>Public base URL for stable user-media links returned in board/DM API responses.</summary>
    public string PublicBaseUrl { get; set; } = "http://localhost:5265";
}
