namespace CableApi.Auth;

public class MinioOptions
{
    public const string SectionName = "Minio";

    public string Endpoint { get; set; } = "localhost:9000";

    public bool UseSsl { get; set; }

    public string AccessKey { get; set; } = "";

    public string SecretKey { get; set; } = "";

    public string PublicBaseUrl { get; set; } = "http://localhost:9000";

    public string PostersBucket { get; set; } = "clm-posters";

    public string UserMediaBucket { get; set; } = "clm-user-media";

    /// <summary>Presigned GET lifetime for user media returned in board/DM API responses.</summary>
    public int PresignedGetExpirySeconds { get; set; } = 3600;
}
