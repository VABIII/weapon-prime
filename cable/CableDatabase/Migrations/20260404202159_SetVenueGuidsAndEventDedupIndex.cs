using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CableDatabase.Migrations
{
    /// <inheritdoc />
    public partial class SetVenueGuidsAndEventDedupIndex : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Stable VenueGuid values for ingest clients (Mercury). Match docs/05-mercury-integration.md.
            migrationBuilder.Sql(
                """
                UPDATE "Venue"."Venues" SET "VenueGuid" = '11111111-1111-4111-8111-111111110001' WHERE "VenueName" = 'The Signal';
                UPDATE "Venue"."Venues" SET "VenueGuid" = '11111111-1111-4111-8111-111111110002' WHERE "VenueName" = 'Barking Legs Theater';
                UPDATE "Venue"."Venues" SET "VenueGuid" = '11111111-1111-4111-8111-111111110003' WHERE "VenueName" = 'Barrelhouse Ballroom';
                UPDATE "Venue"."Venues" SET "VenueGuid" = '11111111-1111-4111-8111-111111110004' WHERE "VenueName" = 'Soldiers and Sailors Memorial Auditorium';
                UPDATE "Venue"."Venues" SET "VenueGuid" = '11111111-1111-4111-8111-111111110005' WHERE "VenueName" = 'The Walker Theatre';
                UPDATE "Venue"."Venues" SET "VenueGuid" = '11111111-1111-4111-8111-111111110006' WHERE "VenueName" = 'The Tivoli Theatre';
                UPDATE "Venue"."Venues" SET "VenueGuid" = '11111111-1111-4111-8111-111111110007' WHERE "VenueName" = 'The Caverns';
                """);

            migrationBuilder.DropIndex(
                name: "IX_Events_VenueId",
                schema: "Event",
                table: "Events");

            migrationBuilder.CreateIndex(
                name: "IX_Events_VenueId_EventLink_NonEmpty",
                schema: "Event",
                table: "Events",
                columns: new[] { "VenueId", "EventLink" },
                unique: true,
                filter: "\"EventLink\" IS NOT NULL AND TRIM(\"EventLink\") <> ''");

            migrationBuilder.CreateIndex(
                name: "IX_Events_VenueId",
                schema: "Event",
                table: "Events",
                column: "VenueId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Events_VenueId",
                schema: "Event",
                table: "Events");

            migrationBuilder.DropIndex(
                name: "IX_Events_VenueId_EventLink_NonEmpty",
                schema: "Event",
                table: "Events");

            migrationBuilder.CreateIndex(
                name: "IX_Events_VenueId",
                schema: "Event",
                table: "Events",
                column: "VenueId");
        }
    }
}
