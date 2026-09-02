using System.Security.Claims;
using CableDatabase.Models;
using Microsoft.EntityFrameworkCore;

namespace CableApi.Services;

public enum UserMediaAccessKind
{
    None,
    PublicBoard,
    DirectMessage
}

public record UserMediaReadContext(UserMedia Media, UserMediaAccessKind AccessKind);

public class MediaReadService(CableDbContext db)
{
    public async Task<UserMediaReadContext?> ResolveAsync(
        Guid mediaId,
        CancellationToken cancellationToken = default)
    {
        var media = await db.UserMedia
            .FirstOrDefaultAsync(m => m.MediaId == mediaId, cancellationToken);
        if (media == null)
            return null;

        var onPublicBoard = await db.PostMedia
            .Where(pm => pm.MediaId == mediaId)
            .AnyAsync(pm => !pm.Post.IsDeleted, cancellationToken);
        if (onPublicBoard)
            return new UserMediaReadContext(media, UserMediaAccessKind.PublicBoard);

        var onMessage = await db.MessageMedia
            .AnyAsync(mm => mm.MediaId == mediaId, cancellationToken);
        if (onMessage)
            return new UserMediaReadContext(media, UserMediaAccessKind.DirectMessage);

        return null;
    }

    public async Task<bool> CanReadDirectMessageMediaAsync(
        Guid mediaId,
        ClaimsPrincipal user,
        CancellationToken cancellationToken = default)
    {
        var userIdValue = user.FindFirst(ClaimTypes.NameIdentifier)?.Value
                          ?? user.FindFirst("sub")?.Value;
        if (userIdValue == null || !Guid.TryParse(userIdValue, out var userId))
            return false;

        var conversationId = await db.MessageMedia
            .Where(mm => mm.MediaId == mediaId)
            .Select(mm => mm.Message.ConversationId)
            .FirstOrDefaultAsync(cancellationToken);
        if (conversationId == default)
            return false;

        return await db.ConversationParticipants
            .AnyAsync(
                p => p.ConversationId == conversationId && p.UserId == userId && p.LeftAt == null,
                cancellationToken);
    }
}
