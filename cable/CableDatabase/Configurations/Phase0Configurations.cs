using CableDatabase.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CableDatabase.Configurations;

public class UsersConfiguration : IEntityTypeConfiguration<Users>
{
    public void Configure(EntityTypeBuilder<Users> builder)
    {
        builder.HasIndex(u => u.Email).IsUnique();
    }
}

public class RefreshTokensConfiguration : IEntityTypeConfiguration<RefreshTokens>
{
    public void Configure(EntityTypeBuilder<RefreshTokens> builder)
    {
        builder.HasIndex(r => r.UserId);
        builder.HasOne(r => r.User)
            .WithMany(u => u.RefreshTokens)
            .HasForeignKey(r => r.UserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class ScrapeRunConfiguration : IEntityTypeConfiguration<ScrapeRun>
{
    public void Configure(EntityTypeBuilder<ScrapeRun> builder)
    {
        builder.HasIndex(s => s.VenueGuid);
        builder.HasIndex(s => s.StartedAt);
    }
}

public class IngestBatchConfiguration : IEntityTypeConfiguration<IngestBatch>
{
    public void Configure(EntityTypeBuilder<IngestBatch> builder)
    {
        builder.HasIndex(b => b.ReceivedAt);
        builder.HasIndex(b => b.IdempotencyKey)
            .IsUnique()
            .HasFilter("\"IdempotencyKey\" IS NOT NULL");
        builder.HasOne(b => b.ScrapeRun)
            .WithMany(s => s.IngestBatches)
            .HasForeignKey(b => b.ScrapeRunId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class VenuesConfiguration : IEntityTypeConfiguration<Venues>
{
    public void Configure(EntityTypeBuilder<Venues> builder)
    {
        builder.HasIndex(v => v.VenueGuid).IsUnique();
        builder.HasIndex(v => v.AutomationStatus);
    }
}
