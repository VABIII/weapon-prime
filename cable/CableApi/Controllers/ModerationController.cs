using System.Security.Claims;
using CableApi.Contracts;
using CableApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace CableApi.Controllers;

[ApiController]
[Route("api/moderation")]
[Authorize]
public class ModerationController(ModerationService moderationService) : ControllerBase
{
    [EnableRateLimiting("authenticated-write")]
    [HttpPost("reports")]
    public async Task<ActionResult<ModerationReportDto>> CreateReport(
        [FromBody] CreateModerationReportDto request,
        CancellationToken cancellationToken)
    {
        var userId = RequireUserId();
        var (report, error) = await moderationService.CreateReportAsync(userId, request, cancellationToken);
        return report == null ? BadRequest(new { title = error }) : Ok(report);
    }

    private Guid RequireUserId()
    {
        var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        if (sub == null || !Guid.TryParse(sub, out var userId))
            throw new InvalidOperationException("Authenticated user id missing.");
        return userId;
    }
}
