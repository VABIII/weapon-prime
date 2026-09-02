using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CableDatabase.Migrations
{
    /// <inheritdoc />
    public partial class Phase0_Foundation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "Ops");

            migrationBuilder.EnsureSchema(
                name: "Auth");

            migrationBuilder.AddColumn<int>(
                name: "AutomationStatus",
                schema: "Venue",
                table: "Venues",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<bool>(
                name: "IsScraperEnabled",
                schema: "Venue",
                table: "Venues",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "LastErrorAt",
                schema: "Venue",
                table: "Venues",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "LastErrorMessage",
                schema: "Venue",
                table: "Venues",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "LastScrapeAt",
                schema: "Venue",
                table: "Venues",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "LastSuccessAt",
                schema: "Venue",
                table: "Venues",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "NextScheduledScrapeAt",
                schema: "Venue",
                table: "Venues",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ScrapeFrequencyMinutes",
                schema: "Venue",
                table: "Venues",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ScrapeRuns",
                schema: "Ops",
                columns: table => new
                {
                    ScrapeRunId = table.Column<Guid>(type: "uuid", nullable: false),
                    VenueGuid = table.Column<Guid>(type: "uuid", nullable: false),
                    StartedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CompletedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    Status = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    ErrorMessage = table.Column<string>(type: "text", nullable: true),
                    EventsFound = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ScrapeRuns", x => x.ScrapeRunId);
                });

            migrationBuilder.CreateTable(
                name: "Users",
                schema: "Auth",
                columns: table => new
                {
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    Email = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                    PasswordHash = table.Column<string>(type: "character varying(512)", maxLength: 512, nullable: false),
                    Role = table.Column<int>(type: "integer", nullable: false),
                    Scopes = table.Column<string>(type: "character varying(1024)", maxLength: 1024, nullable: true),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Users", x => x.UserId);
                });

            migrationBuilder.CreateTable(
                name: "IngestBatches",
                schema: "Ops",
                columns: table => new
                {
                    IngestBatchId = table.Column<Guid>(type: "uuid", nullable: false),
                    ScrapeRunId = table.Column<Guid>(type: "uuid", nullable: true),
                    IdempotencyKey = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: true),
                    ReceivedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatedCount = table.Column<int>(type: "integer", nullable: false),
                    UpdatedCount = table.Column<int>(type: "integer", nullable: false),
                    ErrorCount = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_IngestBatches", x => x.IngestBatchId);
                    table.ForeignKey(
                        name: "FK_IngestBatches_ScrapeRuns_ScrapeRunId",
                        column: x => x.ScrapeRunId,
                        principalSchema: "Ops",
                        principalTable: "ScrapeRuns",
                        principalColumn: "ScrapeRunId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "RefreshTokens",
                schema: "Auth",
                columns: table => new
                {
                    RefreshTokenId = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    TokenHash = table.Column<string>(type: "character varying(512)", maxLength: 512, nullable: false),
                    ExpiresAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RevokedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RefreshTokens", x => x.RefreshTokenId);
                    table.ForeignKey(
                        name: "FK_RefreshTokens_Users_UserId",
                        column: x => x.UserId,
                        principalSchema: "Auth",
                        principalTable: "Users",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Venues_AutomationStatus",
                schema: "Venue",
                table: "Venues",
                column: "AutomationStatus");

            migrationBuilder.CreateIndex(
                name: "IX_Venues_VenueGuid",
                schema: "Venue",
                table: "Venues",
                column: "VenueGuid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_IngestBatches_IdempotencyKey",
                schema: "Ops",
                table: "IngestBatches",
                column: "IdempotencyKey",
                unique: true,
                filter: "\"IdempotencyKey\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_IngestBatches_ReceivedAt",
                schema: "Ops",
                table: "IngestBatches",
                column: "ReceivedAt");

            migrationBuilder.CreateIndex(
                name: "IX_IngestBatches_ScrapeRunId",
                schema: "Ops",
                table: "IngestBatches",
                column: "ScrapeRunId");

            migrationBuilder.CreateIndex(
                name: "IX_RefreshTokens_UserId",
                schema: "Auth",
                table: "RefreshTokens",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_ScrapeRuns_StartedAt",
                schema: "Ops",
                table: "ScrapeRuns",
                column: "StartedAt");

            migrationBuilder.CreateIndex(
                name: "IX_ScrapeRuns_VenueGuid",
                schema: "Ops",
                table: "ScrapeRuns",
                column: "VenueGuid");

            migrationBuilder.CreateIndex(
                name: "IX_Users_Email",
                schema: "Auth",
                table: "Users",
                column: "Email",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "IngestBatches",
                schema: "Ops");

            migrationBuilder.DropTable(
                name: "RefreshTokens",
                schema: "Auth");

            migrationBuilder.DropTable(
                name: "ScrapeRuns",
                schema: "Ops");

            migrationBuilder.DropTable(
                name: "Users",
                schema: "Auth");

            migrationBuilder.DropIndex(
                name: "IX_Venues_AutomationStatus",
                schema: "Venue",
                table: "Venues");

            migrationBuilder.DropIndex(
                name: "IX_Venues_VenueGuid",
                schema: "Venue",
                table: "Venues");

            migrationBuilder.DropColumn(
                name: "AutomationStatus",
                schema: "Venue",
                table: "Venues");

            migrationBuilder.DropColumn(
                name: "IsScraperEnabled",
                schema: "Venue",
                table: "Venues");

            migrationBuilder.DropColumn(
                name: "LastErrorAt",
                schema: "Venue",
                table: "Venues");

            migrationBuilder.DropColumn(
                name: "LastErrorMessage",
                schema: "Venue",
                table: "Venues");

            migrationBuilder.DropColumn(
                name: "LastScrapeAt",
                schema: "Venue",
                table: "Venues");

            migrationBuilder.DropColumn(
                name: "LastSuccessAt",
                schema: "Venue",
                table: "Venues");

            migrationBuilder.DropColumn(
                name: "NextScheduledScrapeAt",
                schema: "Venue",
                table: "Venues");

            migrationBuilder.DropColumn(
                name: "ScrapeFrequencyMinutes",
                schema: "Venue",
                table: "Venues");
        }
    }
}
