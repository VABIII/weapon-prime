namespace CableApi.Contracts;

public class CityDto
{
    public int CityCodeId { get; set; }
    public string CityCode { get; set; } = "";
    public string CityName { get; set; } = "";
    public bool IsActive { get; set; }
}

public class VenueListItemDto
{
    public Guid VenueGuid { get; set; }
    public string VenueName { get; set; } = "";
    public string CityCode { get; set; } = "";
    public string? Phone { get; set; }
    public string? ImageSrc { get; set; }
    public string? ImageAlt { get; set; }
}

public class EventListItemDto
{
    public int EventId { get; set; }
    public Guid VenueGuid { get; set; }
    public string VenueName { get; set; } = "";
    public string CityCode { get; set; } = "";
    public string? EventArtist { get; set; }
    public string? EventDate { get; set; }
    public string? EventTime { get; set; }
    public string? EventLink { get; set; }
    public string? EventImgSrc { get; set; }
}
