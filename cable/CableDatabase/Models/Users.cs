using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CableDatabase.Models;

[Table("Users", Schema = "Auth")]
public class Users
{
    [Key]
    public Guid UserId { get; set; } = Guid.NewGuid();

    [StringLength(256)]
    public required string Email { get; set; }

    [StringLength(128)]
    public string? DisplayName { get; set; }

    [StringLength(512)]
    public required string PasswordHash { get; set; }

    public UserRole Role { get; set; } = UserRole.User;

    /// <summary>Comma-separated scope list for service accounts and admins.</summary>
    [StringLength(1024)]
    public string? Scopes { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public virtual ICollection<RefreshTokens> RefreshTokens { get; set; } = [];
}
