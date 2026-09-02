using CableApi.Auth;
using CableApi.Contracts;
using CableApi.Services;
using CableDatabase.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;

namespace CableApi.Controllers;

[ApiController]
[Route("api/media")]
public class MediaController(
    IMediaStorageService mediaStorage,
    MediaReadService mediaReadService,
    UserMediaUrlBuilder mediaUrls,
    IOptions<MinioOptions> minioOptions,
    CableDbContext db) : ControllerBase
{
    private static readonly HashSet<string> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg", "image/webp", "image/png", "video/mp4", "video/webm"
    };

    [HttpPost("presign")]
    [Authorize(Policy = CablePolicies.MediaUpload)]
    [EnableRateLimiting("authenticated-write")]
    public async Task<ActionResult<PresignUploadResponseDto>> PresignUpload(
        [FromBody] PresignUploadRequestDto request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.FileName))
            return BadRequest(new { title = "FileName is required." });

        var contentType = request.ContentType?.Trim();
        if (!string.IsNullOrWhiteSpace(contentType) && !AllowedContentTypes.Contains(contentType))
            return BadRequest(new { title = "Content type not allowed." });

        var bucket = minioOptions.Value.UserMediaBucket;
        var userIdValue = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                          ?? User.FindFirst("sub")?.Value;
        if (userIdValue == null || !Guid.TryParse(userIdValue, out var userId))
            return Unauthorized();

        var mediaId = Guid.NewGuid();
        var safeName = Path.GetFileName(request.FileName);
        var objectKey = $"user-media/{userId}/{mediaId}/{safeName}";

        var url = await mediaStorage.GetPresignedPutUrlAsync(bucket, objectKey, 900, cancellationToken);
        if (url == null)
            return StatusCode(503, new { title = "Media storage is not configured." });

        db.UserMedia.Add(new UserMedia
        {
            MediaId = mediaId,
            UserId = userId,
            ObjectKey = objectKey,
            FileName = safeName,
            ContentType = contentType,
            Bucket = bucket
        });
        await db.SaveChangesAsync(cancellationToken);

        return Ok(new PresignUploadResponseDto
        {
            MediaId = mediaId,
            UploadUrl = url,
            ObjectKey = objectKey,
            ExpiresInSeconds = 900
        });
    }

    [HttpGet("{mediaId:guid}")]
    [AllowAnonymous]
    [EnableRateLimiting("anonymous-read")]
    public async Task<IActionResult> GetMedia(
        Guid mediaId,
        [FromQuery] string? sig,
        CancellationToken cancellationToken)
    {
        var context = await mediaReadService.ResolveAsync(mediaId, cancellationToken);
        if (context == null)
            return NotFound();

        switch (context.AccessKind)
        {
            case UserMediaAccessKind.PublicBoard:
                break;
            case UserMediaAccessKind.DirectMessage:
                if (!mediaUrls.ValidateMessageMediaSig(mediaId, sig) &&
                    !await mediaReadService.CanReadDirectMessageMediaAsync(mediaId, User, cancellationToken))
                {
                    return Unauthorized();
                }
                break;
            default:
                return NotFound();
        }

        var contentType = context.Media.ContentType ?? "application/octet-stream";
        Response.ContentType = contentType;
        Response.Headers.CacheControl = context.AccessKind == UserMediaAccessKind.PublicBoard
            ? "public, max-age=3600"
            : "private, max-age=3600";

        var ok = await mediaStorage.WriteObjectToAsync(
            context.Media.Bucket,
            context.Media.ObjectKey,
            Response.Body,
            cancellationToken);
        if (!ok)
            return StatusCode(503, new { title = "Media storage is not configured." });

        return new EmptyResult();
    }
}
