namespace CableApi.Contracts;

public class PresignUploadRequestDto
{
    public required string FileName { get; set; }
    public string? ContentType { get; set; }
}

public class PresignUploadResponseDto
{
    public Guid MediaId { get; set; }
    public required string UploadUrl { get; set; }
    public required string ObjectKey { get; set; }
    public int ExpiresInSeconds { get; set; }
}
