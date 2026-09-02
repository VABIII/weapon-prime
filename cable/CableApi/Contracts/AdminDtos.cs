namespace CableApi.Contracts;

public class UpdateVenueAutomationRequestDto
{
    public bool? IsScraperEnabled { get; set; }
    public VenueAutomationStatusDto? AutomationStatus { get; set; }
    public int? ScrapeFrequencyMinutes { get; set; }
    public string? LastErrorMessage { get; set; }
}

public enum VenueAutomationStatusDto
{
    Disabled = 0,
    Enabled = 1,
    Paused = 2,
    Error = 3
}

public class VenueAutomationDto
{
    public int VenueId { get; set; }
    public Guid VenueGuid { get; set; }
    public bool IsScraperEnabled { get; set; }
    public required string AutomationStatus { get; set; }
    public DateTime? LastScrapeAt { get; set; }
    public DateTime? LastSuccessAt { get; set; }
    public DateTime? LastErrorAt { get; set; }
    public string? LastErrorMessage { get; set; }
    public int? ScrapeFrequencyMinutes { get; set; }
    public DateTime? NextScheduledScrapeAt { get; set; }
}
