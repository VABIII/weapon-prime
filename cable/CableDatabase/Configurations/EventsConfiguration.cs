using CableDatabase.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CableDatabase.Configurations;

public class EventsConfiguration : IEntityTypeConfiguration<Events>
{
    public void Configure(EntityTypeBuilder<Events> builder)
    {
        builder.HasIndex(e => e.VenueId);

        builder.HasIndex(e => new { e.VenueId, e.EventLink })
            .IsUnique()
            .HasDatabaseName("IX_Events_VenueId_EventLink_NonEmpty")
            .HasFilter("\"EventLink\" IS NOT NULL AND TRIM(\"EventLink\") <> ''");
    }
}
