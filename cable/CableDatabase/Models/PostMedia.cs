using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("PostMedia", Schema = "Community")]
public class PostMedia
{
    [Key]
    public Guid PostMediaId { get; set; } = Guid.NewGuid();

    public Guid PostId { get; set; }

    public Guid MediaId { get; set; }

    [StringLength(512)]
    public required string ObjectKey { get; set; }

    [StringLength(128)]
    public required string ContentType { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(PostId))]
    public virtual BoardPosts Post { get; set; } = null!;

    [ForeignKey(nameof(MediaId))]
    public virtual UserMedia UserMedia { get; set; } = null!;
}
