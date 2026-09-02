using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("Messages", Schema = "Community")]
public class Messages
{
    [Key]
    public Guid MessageId { get; set; } = Guid.NewGuid();

    public Guid ConversationId { get; set; }

    public Guid AuthorUserId { get; set; }

    [StringLength(8000)]
    public required string Body { get; set; }

    public bool IsDeleted { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(ConversationId))]
    public virtual Conversations Conversation { get; set; } = null!;

    [ForeignKey(nameof(AuthorUserId))]
    public virtual Users Author { get; set; } = null!;

    public virtual ICollection<MessageMedia> Media { get; set; } = [];
}
