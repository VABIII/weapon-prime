using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("MessageMedia", Schema = "Community")]
public class MessageMedia
{
    [Key]
    public Guid MessageMediaId { get; set; } = Guid.NewGuid();

    public Guid MessageId { get; set; }

    public Guid MediaId { get; set; }

    [StringLength(512)]
    public required string ObjectKey { get; set; }

    [StringLength(128)]
    public required string ContentType { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(MessageId))]
    public virtual Messages Message { get; set; } = null!;

    [ForeignKey(nameof(MediaId))]
    public virtual UserMedia UserMedia { get; set; } = null!;
}
