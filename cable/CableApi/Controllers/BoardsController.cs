using System.Security.Claims;
using CableApi.Auth;
using CableApi.Contracts;
using CableApi.Services;
using CableDatabase.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace CableApi.Controllers;

[ApiController]
[Route("api/boards")]
public class BoardsController(BoardService boardService) : ControllerBase
{
    [AllowAnonymous]
    [EnableRateLimiting("anonymous-read")]
    [HttpGet("venues/{venueGuid:guid}/posts")]
    public Task<ActionResult<BoardPostsPageDto>> GetVenuePosts(
        Guid venueGuid,
        [FromQuery] int page = 1,
        [FromQuery] int limit = 50,
        CancellationToken cancellationToken = default) =>
        GetPosts(() => boardService.GetVenuePostsAsync(venueGuid, page, limit, cancellationToken));

    [AllowAnonymous]
    [EnableRateLimiting("anonymous-read")]
    [HttpGet("events/{eventId:int}/posts")]
    public Task<ActionResult<BoardPostsPageDto>> GetEventPosts(
        int eventId,
        [FromQuery] int page = 1,
        [FromQuery] int limit = 50,
        CancellationToken cancellationToken = default) =>
        GetPosts(() => boardService.GetEventPostsAsync(eventId, page, limit, cancellationToken));

    [AllowAnonymous]
    [EnableRateLimiting("anonymous-read")]
    [HttpGet("posts/{postId:guid}")]
    public async Task<ActionResult<BoardPostDto>> GetPost(Guid postId, CancellationToken cancellationToken)
    {
        var post = await boardService.GetPostAsync(postId, cancellationToken);
        return post == null ? NotFound() : Ok(post);
    }

    [Authorize(Policy = CablePolicies.BoardsWrite)]
    [EnableRateLimiting("authenticated-write")]
    [HttpPost("venues/{venueGuid:guid}/posts")]
    public async Task<ActionResult<BoardPostDto>> CreateVenuePost(
        Guid venueGuid,
        [FromBody] CreateBoardPostDto request,
        CancellationToken cancellationToken)
    {
        var userId = RequireUserId();
        var (post, error) = await boardService.CreateVenuePostAsync(venueGuid, userId, request, cancellationToken);
        return post == null ? BadRequest(new { title = error }) : CreatedAtAction(nameof(GetPost), new { postId = post.PostId }, post);
    }

    [Authorize(Policy = CablePolicies.BoardsWrite)]
    [EnableRateLimiting("authenticated-write")]
    [HttpPost("events/{eventId:int}/posts")]
    public async Task<ActionResult<BoardPostDto>> CreateEventPost(
        int eventId,
        [FromBody] CreateBoardPostDto request,
        CancellationToken cancellationToken)
    {
        var userId = RequireUserId();
        var (post, error) = await boardService.CreateEventPostAsync(eventId, userId, request, cancellationToken);
        return post == null ? BadRequest(new { title = error }) : CreatedAtAction(nameof(GetPost), new { postId = post.PostId }, post);
    }

    [Authorize(Policy = CablePolicies.BoardsWrite)]
    [EnableRateLimiting("authenticated-write")]
    [HttpPost("posts/{postId:guid}/replies")]
    public async Task<ActionResult<BoardPostDto>> CreateReply(
        Guid postId,
        [FromBody] CreateBoardPostDto request,
        CancellationToken cancellationToken)
    {
        var userId = RequireUserId();
        var (post, error) = await boardService.CreateReplyAsync(postId, userId, request, cancellationToken);
        return post == null ? BadRequest(new { title = error }) : CreatedAtAction(nameof(GetPost), new { postId = post.PostId }, post);
    }

    [Authorize(Policy = CablePolicies.BoardsWrite)]
    [EnableRateLimiting("authenticated-write")]
    [HttpPatch("posts/{postId:guid}")]
    public async Task<ActionResult<BoardPostDto>> UpdatePost(
        Guid postId,
        [FromBody] UpdateBoardPostDto request,
        CancellationToken cancellationToken)
    {
        var userId = RequireUserId();
        var isModerator = User.IsInRole(UserRole.Admin.ToString());
        var (post, error) = await boardService.UpdatePostAsync(postId, userId, request.Body, isModerator, cancellationToken);
        return post == null ? BadRequest(new { title = error }) : Ok(post);
    }

    [Authorize(Policy = CablePolicies.BoardsWrite)]
    [EnableRateLimiting("authenticated-write")]
    [HttpDelete("posts/{postId:guid}")]
    public async Task<IActionResult> DeletePost(Guid postId, CancellationToken cancellationToken)
    {
        var userId = RequireUserId();
        var isModerator = User.IsInRole(UserRole.Admin.ToString());
        var (success, error) = await boardService.DeletePostAsync(postId, userId, isModerator, cancellationToken);
        return success ? NoContent() : BadRequest(new { title = error });
    }

    private async Task<ActionResult<BoardPostsPageDto>> GetPosts(
        Func<Task<BoardPostsPageDto>> load)
    {
        var page = await load();
        return Ok(page);
    }

    private Guid RequireUserId()
    {
        var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        if (sub == null || !Guid.TryParse(sub, out var userId))
            throw new InvalidOperationException("Authenticated user id missing.");
        return userId;
    }
}
