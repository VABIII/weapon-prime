using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("ModerationReports", Schema = "Community")]
public class ModerationReports
{
    [Key]
    public Guid ReportId { get; set; } = Guid.NewGuid();

    public Guid ReporterUserId { get; set; }

    [StringLength(32)]
    public required string TargetType { get; set; }

    public Guid TargetId { get; set; }

    [StringLength(2000)]
    public string? Reason { get; set; }

    public ModerationReportStatus Status { get; set; } = ModerationReportStatus.Pending;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(ReporterUserId))]
    public virtual Users Reporter { get; set; } = null!;
}
