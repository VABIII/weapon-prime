using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("UserMedia", Schema = "Community")]
public class UserMedia
{
    [Key]
    public Guid MediaId { get; set; }

    public Guid UserId { get; set; }

    [StringLength(512)]
    public required string ObjectKey { get; set; }

    [StringLength(256)]
    public required string FileName { get; set; }

    [StringLength(128)]
    public string? ContentType { get; set; }

    [StringLength(128)]
    public required string Bucket { get; set; }

    public Guid? AttachedPostId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(UserId))]
    public virtual Users User { get; set; } = null!;
}
