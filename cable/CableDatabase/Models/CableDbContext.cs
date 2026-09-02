using Microsoft.EntityFrameworkCore;

namespace CableDatabase.Models;

public class CableDbContext(DbContextOptions<CableDbContext> options) : DbContext(options)
{
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(CableDbContext).Assembly);
        base.OnModelCreating(modelBuilder);
    }
    
    public DbSet<Events> Events { get; set; } = null!;
    public DbSet<Venues> Venues { get; set; } = null!;
    public DbSet<VenueCityCodes> VenueCityCodes { get; set; } = null!;
    public DbSet<VenueAddress> VenueAddress { get; set; } = null!;
    public DbSet<Users> Users { get; set; } = null!;
    public DbSet<RefreshTokens> RefreshTokens { get; set; } = null!;
    public DbSet<ScrapeRun> ScrapeRuns { get; set; } = null!;
    public DbSet<IngestBatch> IngestBatches { get; set; } = null!;
    public DbSet<Boards> Boards { get; set; } = null!;
    public DbSet<BoardPosts> BoardPosts { get; set; } = null!;
    public DbSet<PostMedia> PostMedia { get; set; } = null!;
    public DbSet<UserMedia> UserMedia { get; set; } = null!;
    public DbSet<ModerationReports> ModerationReports { get; set; } = null!;
    public DbSet<Conversations> Conversations { get; set; } = null!;
    public DbSet<ConversationParticipants> ConversationParticipants { get; set; } = null!;
    public DbSet<Messages> Messages { get; set; } = null!;
    public DbSet<MessageMedia> MessageMedia { get; set; } = null!;
}
