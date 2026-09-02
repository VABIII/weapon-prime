namespace CableApi.Contracts;

public class StartScrapeRunRequestDto
{
    public Guid VenueGuid { get; set; }
}

public class ScrapeRunCreatedDto
{
    public Guid ScrapeRunId { get; set; }
}

public class CompleteScrapeRunRequestDto
{
    public int EventsFound { get; set; }
    public string? Status { get; set; }
    public string? ErrorMessage { get; set; }
}
