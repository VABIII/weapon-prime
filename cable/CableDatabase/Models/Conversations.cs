using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("Conversations", Schema = "Community")]
public class Conversations
{
    [Key]
    public Guid ConversationId { get; set; } = Guid.NewGuid();

    public ConversationType Type { get; set; } = ConversationType.Direct;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public virtual ICollection<ConversationParticipants> Participants { get; set; } = [];

    public virtual ICollection<Messages> Messages { get; set; } = [];
}
