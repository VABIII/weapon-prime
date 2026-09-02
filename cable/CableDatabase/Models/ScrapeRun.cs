using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("ScrapeRuns", Schema = "Ops")]
public class ScrapeRun
{
    [Key]
    public Guid ScrapeRunId { get; set; } = Guid.NewGuid();

    public Guid VenueGuid { get; set; }

    public DateTime StartedAt { get; set; } = DateTime.UtcNow;

    public DateTime? CompletedAt { get; set; }

    [StringLength(32)]
    public required string Status { get; set; }

    public string? ErrorMessage { get; set; }

    public int EventsFound { get; set; }

    public virtual ICollection<IngestBatch> IngestBatches { get; set; } = [];
}
