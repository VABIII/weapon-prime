using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("ConversationParticipants", Schema = "Community")]
public class ConversationParticipants
{
    [Key]
    public Guid ParticipantId { get; set; } = Guid.NewGuid();

    public Guid ConversationId { get; set; }

    public Guid UserId { get; set; }

    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;

    public DateTime? LeftAt { get; set; }

    public DateTime? LastReadAt { get; set; }

    [StringLength(32)]
    public string? Role { get; set; }

    [ForeignKey(nameof(ConversationId))]
    public virtual Conversations Conversation { get; set; } = null!;

    [ForeignKey(nameof(UserId))]
    public virtual Users User { get; set; } = null!;
}
