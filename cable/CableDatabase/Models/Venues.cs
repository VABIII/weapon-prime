using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Runtime.Serialization;

namespace CableDatabase.Models;

[Table("Venues", Schema = "Venue")]
public class Venues
{
    public Venues(){}
    public Venues(string venueName, VenueCityCodes venueCityCode)
    {
        VenueName = venueName;
        VenueCityCode = venueCityCode;
        VenueAddress = new VenueAddress();
    }
    
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    [Key]
    public int VenueId { get; set; }
    public Guid VenueGuid { get; set; } = Guid.NewGuid();
    [StringLength(100)] 
    public string VenueName { get; set; }
    public string? VenueImgSrc { get; set; }
    public string? VenueImgAlt { get; set; }
    public int? VenueAddressId { get; set; }
    public string? VenuePhone { get; set; }
    public string? VenueWebsiteUrl { get; set; }
    [Required]
    public VenueCityCodes.VenueCityCodesType VenueCityCodeId { get; set; } = VenueCityCodes.VenueCityCodesType.UKWN;

    public bool IsScraperEnabled { get; set; }

    public VenueAutomationStatus AutomationStatus { get; set; } = VenueAutomationStatus.Disabled;

    public DateTime? LastScrapeAt { get; set; }

    public DateTime? LastSuccessAt { get; set; }

    public DateTime? LastErrorAt { get; set; }

    [StringLength(2000)]
    public string? LastErrorMessage { get; set; }

    public int? ScrapeFrequencyMinutes { get; set; }

    public DateTime? NextScheduledScrapeAt { get; set; }
    
        
    public virtual ICollection<Events>? Events { get; set; }

    [ForeignKey("VenueAddressId")]
    public virtual VenueAddress? VenueAddress { get; set; }
    [ForeignKey("VenueCityCodeId")]
    public virtual VenueCityCodes VenueCityCode { get; set; }
}









































