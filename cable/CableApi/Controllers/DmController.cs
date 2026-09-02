using System.Security.Claims;
using CableApi.Auth;
using CableApi.Contracts;
using CableApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace CableApi.Controllers;

[ApiController]
[Route("api/dm")]
[Authorize]
public class DmController(DmService dmService) : ControllerBase
{
    [HttpGet("conversations")]
    [Authorize(Policy = CablePolicies.DmRead)]
    [EnableRateLimiting("authenticated-read")]
    public async Task<ActionResult<DmInboxDto>> GetInbox(CancellationToken cancellationToken)
    {
        var userId = RequireUserId();
        return Ok(await dmService.GetInboxAsync(userId, cancellationToken));
    }

    [HttpPost("conversations")]
    [Authorize(Policy = CablePolicies.DmWrite)]
    [EnableRateLimiting("authenticated-write")]
    public async Task<ActionResult<ConversationSummaryDto>> CreateConversation(
        [FromBody] CreateConversationDto request,
        CancellationToken cancellationToken)
    {
        var userId = RequireUserId();
        var (conversation, error) = await dmService.FindOrCreateDirectAsync(userId, request, cancellationToken);
        return conversation == null ? BadRequest(new { title = error }) : Ok(conversation);
    }

    [HttpGet("conversations/{conversationId:guid}/messages")]
    [Authorize(Policy = CablePolicies.DmRead)]
    [EnableRateLimiting("authenticated-read")]
    public async Task<ActionResult<DmMessagesPageDto>> GetMessages(
        Guid conversationId,
        [FromQuery] DateTime? since,
        [FromQuery] int page = 1,
        [FromQuery] int limit = 50,
        CancellationToken cancellationToken = default)
    {
        var userId = RequireUserId();
        var pageResult = await dmService.GetMessagesAsync(userId, conversationId, since, page, limit, cancellationToken);
        return pageResult == null ? NotFound() : Ok(pageResult);
    }

    [HttpPost("conversations/{conversationId:guid}/messages")]
    [Authorize(Policy = CablePolicies.DmWrite)]
    [EnableRateLimiting("authenticated-write")]
    public async Task<ActionResult<DmMessageDto>> SendMessage(
        Guid conversationId,
        [FromBody] CreateDmMessageDto request,
        CancellationToken cancellationToken)
    {
        var userId = RequireUserId();
        var (message, error) = await dmService.SendMessageAsync(userId, conversationId, request, cancellationToken);
        return message == null ? BadRequest(new { title = error }) : Ok(message);
    }

    [HttpPatch("conversations/{conversationId:guid}/read")]
    [Authorize(Policy = CablePolicies.DmRead)]
    public async Task<IActionResult> MarkRead(Guid conversationId, CancellationToken cancellationToken)
    {
        var userId = RequireUserId();
        var ok = await dmService.MarkReadAsync(userId, conversationId, cancellationToken);
        return ok ? NoContent() : NotFound();
    }

    private Guid RequireUserId()
    {
        var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        if (sub == null || !Guid.TryParse(sub, out var userId))
            throw new InvalidOperationException("Authenticated user id missing.");
        return userId;
    }
}
