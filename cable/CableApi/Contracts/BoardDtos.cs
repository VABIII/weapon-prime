namespace CableApi.Contracts;

public class BoardPostDto
{
    public Guid PostId { get; set; }
    public Guid BoardId { get; set; }
    public Guid? ParentPostId { get; set; }
    public required string Body { get; set; }
    public required string AuthorDisplayName { get; set; }
    public Guid AuthorUserId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public IReadOnlyList<BoardPostMediaDto> Media { get; set; } = [];
}

public class BoardPostMediaDto
{
    public Guid MediaId { get; set; }
    public required string Url { get; set; }
    public required string ContentType { get; set; }
}

public class BoardPostsPageDto
{
    public IReadOnlyList<BoardPostDto> Items { get; set; } = [];
    public int Page { get; set; }
    public int Limit { get; set; }
    public int TotalCount { get; set; }
}

public class CreateBoardPostDto
{
    public required string Body { get; set; }
    public Guid? ParentPostId { get; set; }
    public IReadOnlyList<Guid>? MediaIds { get; set; }
}

public class UpdateBoardPostDto
{
    public required string Body { get; set; }
}

public class CreateModerationReportDto
{
    public required string TargetType { get; set; }
    public Guid TargetId { get; set; }
    public string? Reason { get; set; }
}

public class ModerationReportDto
{
    public Guid ReportId { get; set; }
    public required string TargetType { get; set; }
    public Guid TargetId { get; set; }
    public string? Reason { get; set; }
    public required string Status { get; set; }
    public DateTime CreatedAt { get; set; }
}
