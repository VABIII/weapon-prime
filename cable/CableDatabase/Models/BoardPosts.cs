using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("BoardPosts", Schema = "Community")]
public class BoardPosts
{
    [Key]
    public Guid PostId { get; set; } = Guid.NewGuid();

    public Guid BoardId { get; set; }

    public Guid AuthorUserId { get; set; }

    public Guid? ParentPostId { get; set; }

    [StringLength(8000)]
    public required string Body { get; set; }

    public bool IsDeleted { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    [ForeignKey(nameof(BoardId))]
    public virtual Boards Board { get; set; } = null!;

    [ForeignKey(nameof(AuthorUserId))]
    public virtual Users Author { get; set; } = null!;

    [ForeignKey(nameof(ParentPostId))]
    public virtual BoardPosts? ParentPost { get; set; }

    public virtual ICollection<BoardPosts> Replies { get; set; } = [];

    public virtual ICollection<PostMedia> Media { get; set; } = [];
}
