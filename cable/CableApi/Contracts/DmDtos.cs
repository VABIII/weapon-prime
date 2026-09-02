namespace CableApi.Contracts;

public class DmParticipantDto
{
    public Guid UserId { get; set; }
    public required string DisplayName { get; set; }
    public required string Email { get; set; }
}

public class DmLastMessageDto
{
    public required string BodyPreview { get; set; }
    public DateTime CreatedAt { get; set; }
    public Guid AuthorUserId { get; set; }
}

public class ConversationSummaryDto
{
    public Guid ConversationId { get; set; }
    public required string Type { get; set; }
    public required DmParticipantDto OtherParticipant { get; set; }
    public DmLastMessageDto? LastMessage { get; set; }
    public int UnreadCount { get; set; }
}

public class DmInboxDto
{
    public IReadOnlyList<ConversationSummaryDto> Conversations { get; set; } = [];
    public int TotalUnreadCount { get; set; }
}

public class CreateConversationDto
{
    public Guid? OtherUserId { get; set; }
    public string? OtherUserEmail { get; set; }
}

public class DmMessageMediaDto
{
    public Guid MediaId { get; set; }
    public required string Url { get; set; }
    public required string ContentType { get; set; }
}

public class DmMessageDto
{
    public Guid MessageId { get; set; }
    public Guid ConversationId { get; set; }
    public Guid AuthorUserId { get; set; }
    public required string AuthorDisplayName { get; set; }
    public required string Body { get; set; }
    public DateTime CreatedAt { get; set; }
    public IReadOnlyList<DmMessageMediaDto> Media { get; set; } = [];
}

public class DmMessagesPageDto
{
    public IReadOnlyList<DmMessageDto> Items { get; set; } = [];
    public int Page { get; set; }
    public int Limit { get; set; }
    public int TotalCount { get; set; }
}

public class CreateDmMessageDto
{
    public required string Body { get; set; }
    public IReadOnlyList<Guid>? MediaIds { get; set; }
}
