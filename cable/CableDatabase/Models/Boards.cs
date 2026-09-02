using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("Boards", Schema = "Community")]
public class Boards
{
    [Key]
    public Guid BoardId { get; set; } = Guid.NewGuid();

    public BoardScopeType ScopeType { get; set; }

    public Guid? VenueGuid { get; set; }

    public int? EventId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public virtual ICollection<BoardPosts> Posts { get; set; } = [];
}
