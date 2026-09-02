using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("RefreshTokens", Schema = "Auth")]
public class RefreshTokens
{
    [Key]
    public Guid RefreshTokenId { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    [StringLength(512)]
    public required string TokenHash { get; set; }

    public DateTime ExpiresAt { get; set; }

    public DateTime? RevokedAt { get; set; }

    [ForeignKey(nameof(UserId))]
    public virtual Users User { get; set; } = null!;
}
