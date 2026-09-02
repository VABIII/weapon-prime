using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("VenueCityCodes", Schema = "Venue")]
public class VenueCityCodes
{
    public enum VenueCityCodesType
    {
        UKWN = 1,
        CHAT = 2,
        HSVL = 3,
        BHAM = 4,
    }
    
    public VenueCityCodes(String venueCityCode = "UKWN", String venueCityName = "Unknown")
    {
        CreateDate = DateTime.Now;
        VenueCityCode = venueCityCode;
        VenueCityName = venueCityName;
    }

    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    [Key]
    public VenueCityCodesType VenueCityCodeId { get; set; }
    [StringLength(4)]
    public string VenueCityCode { get; set; }
    [StringLength(100)]
    public string VenueCityName { get; set; }
    public DateTime? CreateDate { get; set; }
    public bool IsActive { get; set; } = false;

    public virtual ICollection<Venues>? Venues { get; set; }
}