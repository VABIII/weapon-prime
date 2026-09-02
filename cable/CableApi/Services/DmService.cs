using CableApi.Contracts;
using CableDatabase.Models;
using Microsoft.EntityFrameworkCore;

namespace CableApi.Services;

public class DmService(
    CableDbContext db,
    UserMediaUrlBuilder mediaUrls,
    ILogger<DmService> logger)
{
    private static readonly HashSet<string> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg", "image/webp", "image/png", "video/mp4", "video/webm"
    };

    public async Task<DmInboxDto> GetInboxAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var participantRows = await db.ConversationParticipants
            .Where(p => p.UserId == userId && p.LeftAt == null)
            .Include(p => p.Conversation)
            .ThenInclude(c => c.Participants)
            .ThenInclude(p => p.User)
            .ToListAsync(cancellationToken);

        var conversationIds = participantRows.Select(p => p.ConversationId).ToList();
        var allMessages = await db.Messages
            .Where(m => conversationIds.Contains(m.ConversationId) && !m.IsDeleted)
            .OrderByDescending(m => m.CreatedAt)
            .ToListAsync(cancellationToken);
        var lastByConversation = allMessages
            .GroupBy(m => m.ConversationId)
            .ToDictionary(g => g.Key, g => g.First());

        var summaries = new List<ConversationSummaryDto>();
        var totalUnread = 0;

        foreach (var row in participantRows)
        {
            var other = row.Conversation.Participants
                .FirstOrDefault(p => p.UserId != userId && p.LeftAt == null);
            if (other == null)
                continue;

            lastByConversation.TryGetValue(row.ConversationId, out var lastMessage);
            var lastRead = row.LastReadAt ?? DateTime.MinValue;
            var unread = await db.Messages
                .Where(m => m.ConversationId == row.ConversationId && !m.IsDeleted)
                .Where(m => m.AuthorUserId != userId && m.CreatedAt > lastRead)
                .CountAsync(cancellationToken);
            totalUnread += unread;

            summaries.Add(new ConversationSummaryDto
            {
                ConversationId = row.ConversationId,
                Type = row.Conversation.Type.ToString(),
                OtherParticipant = MapParticipant(other.User),
                LastMessage = lastMessage == null ? null : new DmLastMessageDto
                {
                    BodyPreview = PreviewBody(lastMessage.Body),
                    CreatedAt = lastMessage.CreatedAt,
                    AuthorUserId = lastMessage.AuthorUserId
                },
                UnreadCount = unread
            });
        }

        return new DmInboxDto
        {
            Conversations = summaries
                .OrderByDescending(c => c.LastMessage?.CreatedAt ?? DateTime.MinValue)
                .ToList(),
            TotalUnreadCount = totalUnread
        };
    }

    public async Task<(ConversationSummaryDto? Conversation, string? Error)> FindOrCreateDirectAsync(
        Guid userId,
        CreateConversationDto request,
        CancellationToken cancellationToken = default)
    {
        var otherUser = await ResolveOtherUserAsync(request, cancellationToken);
        if (otherUser == null)
            return (null, "Other user not found.");
        if (otherUser.UserId == userId)
            return (null, "Cannot start a conversation with yourself.");

        var myIds = db.ConversationParticipants
            .Where(p => p.UserId == userId && p.LeftAt == null)
            .Select(p => p.ConversationId);
        var conversation = await db.Conversations
            .Where(c => c.Type == ConversationType.Direct)
            .Where(c => myIds.Contains(c.ConversationId))
            .Where(c => c.Participants.Any(p => p.UserId == otherUser.UserId && p.LeftAt == null))
            .Include(c => c.Participants)
            .ThenInclude(p => p.User)
            .FirstOrDefaultAsync(cancellationToken);

        if (conversation == null)
        {
            conversation = new Conversations { Type = ConversationType.Direct };
            db.Conversations.Add(conversation);
            db.ConversationParticipants.AddRange(
                new ConversationParticipants { ConversationId = conversation.ConversationId, UserId = userId },
                new ConversationParticipants { ConversationId = conversation.ConversationId, UserId = otherUser.UserId });
            await db.SaveChangesAsync(cancellationToken);
            await db.Entry(conversation).Collection(c => c.Participants).Query().Include(p => p.User).LoadAsync(cancellationToken);
            logger.LogInformation("Created direct conversation {ConversationId}", conversation.ConversationId);
        }

        return (new ConversationSummaryDto
        {
            ConversationId = conversation.ConversationId,
            Type = conversation.Type.ToString(),
            OtherParticipant = MapParticipant(otherUser),
            UnreadCount = 0
        }, null);
    }

    public async Task<DmMessagesPageDto?> GetMessagesAsync(
        Guid userId,
        Guid conversationId,
        DateTime? since,
        int page,
        int limit,
        CancellationToken cancellationToken = default)
    {
        if (!await IsParticipantAsync(userId, conversationId, cancellationToken))
            return null;

        page = Math.Max(1, page);
        limit = Math.Clamp(limit, 1, 100);

        var query = db.Messages
            .Where(m => m.ConversationId == conversationId && !m.IsDeleted);
        if (since != null)
            query = query.Where(m => m.CreatedAt > since.Value);

        var total = await query.CountAsync(cancellationToken);
        var messages = await query
            .Include(m => m.Author)
            .Include(m => m.Media)
            .ThenInclude(mm => mm.UserMedia)
            .OrderByDescending(m => m.CreatedAt)
            .Skip((page - 1) * limit)
            .Take(limit)
            .ToListAsync(cancellationToken);

        await MarkReadAsync(userId, conversationId, cancellationToken);

        return new DmMessagesPageDto
        {
            Items = messages.Select(MapMessage).Reverse().ToList(),
            Page = page,
            Limit = limit,
            TotalCount = total
        };
    }

    public async Task<(DmMessageDto? Message, string? Error)> SendMessageAsync(
        Guid userId,
        Guid conversationId,
        CreateDmMessageDto request,
        CancellationToken cancellationToken = default)
    {
        if (!await IsParticipantAsync(userId, conversationId, cancellationToken))
            return (null, "Conversation not found.");

        var body = request.Body?.Trim() ?? "";
        var mediaIds = request.MediaIds?.Distinct().ToList() ?? [];
        if (string.IsNullOrEmpty(body) && mediaIds.Count == 0)
            return (null, "Message must include text or media.");

        var usedMediaIds = db.PostMedia.Select(pm => pm.MediaId)
            .Union(db.MessageMedia.Select(mm => mm.MediaId));
        var mediaEntities = await db.UserMedia
            .Where(m => mediaIds.Contains(m.MediaId) && m.UserId == userId && m.AttachedPostId == null)
            .Where(m => !usedMediaIds.Contains(m.MediaId))
            .ToListAsync(cancellationToken);
        if (mediaEntities.Count != mediaIds.Count)
            return (null, "One or more media items are invalid or already attached.");

        foreach (var media in mediaEntities)
        {
            if (!string.IsNullOrWhiteSpace(media.ContentType) && !AllowedContentTypes.Contains(media.ContentType))
                return (null, $"Content type not allowed: {media.ContentType}");
        }

        var message = new Messages
        {
            ConversationId = conversationId,
            AuthorUserId = userId,
            Body = body
        };
        db.Messages.Add(message);
        await db.SaveChangesAsync(cancellationToken);

        foreach (var media in mediaEntities)
        {
            db.MessageMedia.Add(new MessageMedia
            {
                MessageId = message.MessageId,
                MediaId = media.MediaId,
                ObjectKey = media.ObjectKey,
                ContentType = media.ContentType ?? "application/octet-stream"
            });
        }
        await db.SaveChangesAsync(cancellationToken);

        var loaded = await db.Messages
            .Include(m => m.Author)
            .Include(m => m.Media)
            .ThenInclude(mm => mm.UserMedia)
            .FirstAsync(m => m.MessageId == message.MessageId, cancellationToken);

        await MarkReadAsync(userId, conversationId, cancellationToken);
        return (MapMessage(loaded), null);
    }

    public async Task<bool> MarkReadAsync(Guid userId, Guid conversationId, CancellationToken cancellationToken = default)
    {
        var participant = await db.ConversationParticipants
            .FirstOrDefaultAsync(p => p.ConversationId == conversationId && p.UserId == userId && p.LeftAt == null, cancellationToken);
        if (participant == null)
            return false;

        participant.LastReadAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    private async Task<Users?> ResolveOtherUserAsync(CreateConversationDto request, CancellationToken cancellationToken)
    {
        if (request.OtherUserId != null)
            return await db.Users.FirstOrDefaultAsync(u => u.UserId == request.OtherUserId && u.IsActive, cancellationToken);

        if (!string.IsNullOrWhiteSpace(request.OtherUserEmail))
        {
            var email = request.OtherUserEmail.Trim().ToLowerInvariant();
            return await db.Users.FirstOrDefaultAsync(u => u.Email == email && u.IsActive, cancellationToken);
        }

        return null;
    }

    private async Task<bool> IsParticipantAsync(Guid userId, Guid conversationId, CancellationToken cancellationToken) =>
        await db.ConversationParticipants
            .AnyAsync(p => p.ConversationId == conversationId && p.UserId == userId && p.LeftAt == null, cancellationToken);

    private DmMessageDto MapMessage(Messages message) => new()
    {
        MessageId = message.MessageId,
        ConversationId = message.ConversationId,
        AuthorUserId = message.AuthorUserId,
        AuthorDisplayName = message.Author.DisplayName ?? message.Author.Email.Split('@')[0],
        Body = message.Body,
        CreatedAt = message.CreatedAt,
        Media = message.Media.Select(m => new DmMessageMediaDto
        {
            MediaId = m.MediaId,
            ContentType = m.ContentType,
            Url = mediaUrls.MessageMediaUrl(m.MediaId)
        }).ToList()
    };

    private static DmParticipantDto MapParticipant(Users user) => new()
    {
        UserId = user.UserId,
        Email = user.Email,
        DisplayName = user.DisplayName ?? user.Email.Split('@')[0]
    };

    private static string PreviewBody(string body)
    {
        var trimmed = body.Trim();
        if (trimmed.Length <= 120) return trimmed;
        return trimmed[..117] + "...";
    }
}
