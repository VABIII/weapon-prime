using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("IngestBatches", Schema = "Ops")]
public class IngestBatch
{
    [Key]
    public Guid IngestBatchId { get; set; } = Guid.NewGuid();

    public Guid? ScrapeRunId { get; set; }

    [StringLength(128)]
    public string? IdempotencyKey { get; set; }

    public DateTime ReceivedAt { get; set; } = DateTime.UtcNow;

    public int CreatedCount { get; set; }

    public int UpdatedCount { get; set; }

    public int ErrorCount { get; set; }

    [ForeignKey(nameof(ScrapeRunId))]
    public virtual ScrapeRun? ScrapeRun { get; set; }
}
