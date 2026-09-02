namespace CableApi.Contracts;

public class EventIngestItemDto
{
    public Guid VenueGuid { get; set; }
    public string? EventArtist { get; set; }
    public string? EventDate { get; set; }
    public string? EventTime { get; set; }
    public string? EventLink { get; set; }
    public string? EventImgSrc { get; set; }
}

public class EventIngestBatchDto
{
    public Guid? ScrapeRunId { get; set; }
    public string? IdempotencyKey { get; set; }
    public List<EventIngestItemDto> Events { get; set; } = new();
}

public class EventIngestErrorDto
{
    public int Index { get; set; }
    public string Message { get; set; } = "";
}

public class EventIngestResponseDto
{
    public Guid? IngestBatchId { get; set; }
    public int Created { get; set; }
    public int Updated { get; set; }
    public int Skipped { get; set; }
    public List<EventIngestErrorDto> Errors { get; set; } = new();
}
