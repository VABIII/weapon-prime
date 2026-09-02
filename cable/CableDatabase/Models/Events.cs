using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;


namespace CableDatabase.Models;

[Table("Events", Schema = "Event")]
public class Events
{
    public Events(){}
    
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    [Key]
    public int EventId { get; set; }
    public string? EventArtist { get; set; }
    public DateOnly? EventDate { get; set; }
    public TimeOnly? EventTime {get; set;}
    public string? EventLink { get; set; }
    public string? EventImgSrc { get; set; }
    public int? VenueId { get; set; }
    public DateTime? CreateDate { get; set; } = DateTime.Now;
        
    [ForeignKey("VenueId")]
    public virtual Venues Venue { get; set; }
        
}
