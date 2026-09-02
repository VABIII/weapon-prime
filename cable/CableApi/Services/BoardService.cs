using CableApi.Contracts;
using CableDatabase.Models;
using Microsoft.EntityFrameworkCore;

namespace CableApi.Services;

public class BoardService(
    CableDbContext db,
    UserMediaUrlBuilder mediaUrls,
    ILogger<BoardService> logger)
{
    private static readonly HashSet<string> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg", "image/webp", "image/png", "video/mp4", "video/webm"
    };

    public async Task<BoardPostsPageDto> GetVenuePostsAsync(
        Guid venueGuid,
        int page,
        int limit,
        CancellationToken cancellationToken = default)
    {
        var board = await db.Boards
            .FirstOrDefaultAsync(b => b.ScopeType == BoardScopeType.Venue && b.VenueGuid == venueGuid, cancellationToken);
        if (board == null)
            return EmptyPage(page, limit);

        return await GetBoardPostsAsync(board.BoardId, page, limit, cancellationToken);
    }

    public async Task<BoardPostsPageDto> GetEventPostsAsync(
        int eventId,
        int page,
        int limit,
        CancellationToken cancellationToken = default)
    {
        var board = await db.Boards
            .FirstOrDefaultAsync(b => b.ScopeType == BoardScopeType.Event && b.EventId == eventId, cancellationToken);
        if (board == null)
            return EmptyPage(page, limit);

        return await GetBoardPostsAsync(board.BoardId, page, limit, cancellationToken);
    }

    public async Task<BoardPostDto?> GetPostAsync(Guid postId, CancellationToken cancellationToken = default)
    {
        var post = await db.BoardPosts
            .Include(p => p.Author)
            .Include(p => p.Media)
            .ThenInclude(m => m.UserMedia)
            .FirstOrDefaultAsync(p => p.PostId == postId && !p.IsDeleted, cancellationToken);
        return post == null ? null : MapPost(post);
    }

    public async Task<(BoardPostDto? Post, string? Error)> CreateVenuePostAsync(
        Guid venueGuid,
        Guid userId,
        CreateBoardPostDto request,
        CancellationToken cancellationToken = default)
    {
        var venueExists = await db.Venues.AnyAsync(v => v.VenueGuid == venueGuid, cancellationToken);
        if (!venueExists)
            return (null, "Venue not found.");

        var board = await GetOrCreateVenueBoardAsync(venueGuid, cancellationToken);
        return await CreatePostAsync(board.BoardId, userId, request, cancellationToken);
    }

    public async Task<(BoardPostDto? Post, string? Error)> CreateEventPostAsync(
        int eventId,
        Guid userId,
        CreateBoardPostDto request,
        CancellationToken cancellationToken = default)
    {
        var eventExists = await db.Events.AnyAsync(e => e.EventId == eventId, cancellationToken);
        if (!eventExists)
            return (null, "Event not found.");

        var board = await GetOrCreateEventBoardAsync(eventId, cancellationToken);
        return await CreatePostAsync(board.BoardId, userId, request, cancellationToken);
    }

    public async Task<(BoardPostDto? Post, string? Error)> CreateReplyAsync(
        Guid parentPostId,
        Guid userId,
        CreateBoardPostDto request,
        CancellationToken cancellationToken = default)
    {
        var parent = await db.BoardPosts
            .FirstOrDefaultAsync(p => p.PostId == parentPostId && !p.IsDeleted, cancellationToken);
        if (parent == null)
            return (null, "Parent post not found.");

        var replyRequest = new CreateBoardPostDto
        {
            Body = request.Body,
            ParentPostId = parentPostId,
            MediaIds = request.MediaIds
        };
        return await CreatePostAsync(parent.BoardId, userId, replyRequest, cancellationToken);
    }

    public async Task<(BoardPostDto? Post, string? Error)> UpdatePostAsync(
        Guid postId,
        Guid userId,
        string body,
        bool isModerator,
        CancellationToken cancellationToken = default)
    {
        var post = await db.BoardPosts
            .Include(p => p.Author)
            .Include(p => p.Media)
            .ThenInclude(m => m.UserMedia)
            .FirstOrDefaultAsync(p => p.PostId == postId && !p.IsDeleted, cancellationToken);
        if (post == null)
            return (null, "Post not found.");
        if (post.AuthorUserId != userId && !isModerator)
            return (null, "Not authorized to edit this post.");

        var trimmed = body.Trim();
        if (string.IsNullOrEmpty(trimmed))
            return (null, "Post body is required.");

        post.Body = trimmed;
        post.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return (MapPost(post), null);
    }

    public async Task<(bool Success, string? Error)> DeletePostAsync(
        Guid postId,
        Guid userId,
        bool isModerator,
        CancellationToken cancellationToken = default)
    {
        var post = await db.BoardPosts
            .FirstOrDefaultAsync(p => p.PostId == postId && !p.IsDeleted, cancellationToken);
        if (post == null)
            return (false, "Post not found.");
        if (post.AuthorUserId != userId && !isModerator)
            return (false, "Not authorized to delete this post.");

        post.IsDeleted = true;
        post.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return (true, null);
    }

    private async Task<Boards> GetOrCreateVenueBoardAsync(Guid venueGuid, CancellationToken cancellationToken)
    {
        var board = await db.Boards
            .FirstOrDefaultAsync(b => b.ScopeType == BoardScopeType.Venue && b.VenueGuid == venueGuid, cancellationToken);
        if (board != null)
            return board;

        board = new Boards { ScopeType = BoardScopeType.Venue, VenueGuid = venueGuid };
        db.Boards.Add(board);
        await db.SaveChangesAsync(cancellationToken);
        return board;
    }

    private async Task<Boards> GetOrCreateEventBoardAsync(int eventId, CancellationToken cancellationToken)
    {
        var board = await db.Boards
            .FirstOrDefaultAsync(b => b.ScopeType == BoardScopeType.Event && b.EventId == eventId, cancellationToken);
        if (board != null)
            return board;

        board = new Boards { ScopeType = BoardScopeType.Event, EventId = eventId };
        db.Boards.Add(board);
        await db.SaveChangesAsync(cancellationToken);
        return board;
    }

    private async Task<(BoardPostDto? Post, string? Error)> CreatePostAsync(
        Guid boardId,
        Guid userId,
        CreateBoardPostDto request,
        CancellationToken cancellationToken)
    {
        var body = request.Body?.Trim() ?? "";
        var mediaIds = request.MediaIds?.Distinct().ToList() ?? [];
        if (string.IsNullOrEmpty(body) && mediaIds.Count == 0)
            return (null, "Post must include text or at least one image.");

        if (request.ParentPostId != null)
        {
            var parentOk = await db.BoardPosts
                .AnyAsync(p => p.PostId == request.ParentPostId && p.BoardId == boardId && !p.IsDeleted, cancellationToken);
            if (!parentOk)
                return (null, "Parent post not found on this board.");
        }

        var mediaEntities = await db.UserMedia
            .Where(m => mediaIds.Contains(m.MediaId) && m.UserId == userId && m.AttachedPostId == null)
            .ToListAsync(cancellationToken);
        if (mediaEntities.Count != mediaIds.Count)
            return (null, "One or more media items are invalid or already attached.");

        foreach (var media in mediaEntities)
        {
            if (!string.IsNullOrWhiteSpace(media.ContentType) && !AllowedContentTypes.Contains(media.ContentType))
                return (null, $"Content type not allowed: {media.ContentType}");
        }

        var post = new BoardPosts
        {
            BoardId = boardId,
            AuthorUserId = userId,
            ParentPostId = request.ParentPostId,
            Body = body
        };
        db.BoardPosts.Add(post);
        await db.SaveChangesAsync(cancellationToken);

        foreach (var media in mediaEntities)
        {
            media.AttachedPostId = post.PostId;
            db.PostMedia.Add(new PostMedia
            {
                PostId = post.PostId,
                MediaId = media.MediaId,
                ObjectKey = media.ObjectKey,
                ContentType = media.ContentType ?? "application/octet-stream"
            });
        }
        await db.SaveChangesAsync(cancellationToken);

        var loaded = await db.BoardPosts
            .Include(p => p.Author)
            .Include(p => p.Media)
            .ThenInclude(m => m.UserMedia)
            .FirstAsync(p => p.PostId == post.PostId, cancellationToken);
        logger.LogInformation("Created board post {PostId} on board {BoardId}", post.PostId, boardId);
        return (MapPost(loaded), null);
    }

    private async Task<BoardPostsPageDto> GetBoardPostsAsync(
        Guid boardId,
        int page,
        int limit,
        CancellationToken cancellationToken)
    {
        page = Math.Max(1, page);
        limit = Math.Clamp(limit, 1, 100);

        var query = db.BoardPosts
            .Where(p => p.BoardId == boardId && !p.IsDeleted);

        var total = await query.CountAsync(cancellationToken);
        var posts = await query
            .Include(p => p.Author)
            .Include(p => p.Media)
            .ThenInclude(m => m.UserMedia)
            .OrderByDescending(p => p.CreatedAt)
            .Skip((page - 1) * limit)
            .Take(limit)
            .ToListAsync(cancellationToken);

        return new BoardPostsPageDto
        {
            Items = posts.Select(MapPost).ToList(),
            Page = page,
            Limit = limit,
            TotalCount = total
        };
    }

    private BoardPostDto MapPost(BoardPosts post) => new()
    {
        PostId = post.PostId,
        BoardId = post.BoardId,
        ParentPostId = post.ParentPostId,
        Body = post.Body,
        AuthorUserId = post.AuthorUserId,
        AuthorDisplayName = post.Author.DisplayName ?? post.Author.Email.Split('@')[0],
        CreatedAt = post.CreatedAt,
        UpdatedAt = post.UpdatedAt,
        Media = post.Media.Select(m => new BoardPostMediaDto
        {
            MediaId = m.MediaId,
            ContentType = m.ContentType,
            Url = mediaUrls.BoardMediaUrl(m.MediaId)
        }).ToList()
    };

    private static BoardPostsPageDto EmptyPage(int page, int limit) => new()
    {
        Page = Math.Max(1, page),
        Limit = Math.Clamp(limit, 1, 100),
        TotalCount = 0
    };
}
