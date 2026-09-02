using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("VenueAddress", Schema = "Venue")]
public class VenueAddress
{
    public VenueAddress()
    {
        CreateDate = DateTime.Now;
    }
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    [Key]
    public int VenueAddressId { get; set; }
    public int VenueId { get; set; }
    public string Street { get; set; }
    public string City { get; set; }
    public string State { get; set; }
    public string ZipCode { get; set; }
    public string DirectionsUrl { get; set; }
    public DateTime? CreateDate { get; set; }
    
    [ForeignKey("VenueId")]
    public virtual Venues Venue { get; set; }
}