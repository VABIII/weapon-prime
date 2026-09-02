using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CableDatabase.Migrations
{
    /// <inheritdoc />
    public partial class InitialMigration : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "Event");

            migrationBuilder.EnsureSchema(
                name: "Venue");

            migrationBuilder.CreateTable(
                name: "VenueCityCodes",
                schema: "Venue",
                columns: table => new
                {
                    VenueCityCodeId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    VenueCityCode = table.Column<string>(type: "character varying(4)", maxLength: 4, nullable: false),
                    VenueCityName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    CreateDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_VenueCityCodes", x => x.VenueCityCodeId);
                });

            migrationBuilder.CreateTable(
                name: "Events",
                schema: "Event",
                columns: table => new
                {
                    EventId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    EventArtist = table.Column<string>(type: "text", nullable: true),
                    EventDate = table.Column<DateOnly>(type: "date", nullable: true),
                    EventTime = table.Column<TimeOnly>(type: "time without time zone", nullable: true),
                    EventLink = table.Column<string>(type: "text", nullable: true),
                    EventImgSrc = table.Column<string>(type: "text", nullable: true),
                    VenueId = table.Column<int>(type: "integer", nullable: true),
                    CreateDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Events", x => x.EventId);
                });

            migrationBuilder.CreateTable(
                name: "VenueAddress",
                schema: "Venue",
                columns: table => new
                {
                    VenueAddressId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    VenueId = table.Column<int>(type: "integer", nullable: false),
                    Street = table.Column<string>(type: "text", nullable: false),
                    City = table.Column<string>(type: "text", nullable: false),
                    State = table.Column<string>(type: "text", nullable: false),
                    ZipCode = table.Column<string>(type: "text", nullable: false),
                    DirectionsUrl = table.Column<string>(type: "text", nullable: false),
                    CreateDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_VenueAddress", x => x.VenueAddressId);
                });

            migrationBuilder.CreateTable(
                name: "Venues",
                schema: "Venue",
                columns: table => new
                {
                    VenueId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    VenueGuid = table.Column<Guid>(type: "uuid", nullable: false),
                    VenueName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    VenueImgSrc = table.Column<string>(type: "text", nullable: true),
                    VenueImgAlt = table.Column<string>(type: "text", nullable: true),
                    VenueAddressId = table.Column<int>(type: "integer", nullable: true),
                    VenuePhone = table.Column<string>(type: "text", nullable: true),
                    VenueCityCodeId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Venues", x => x.VenueId);
                    table.ForeignKey(
                        name: "FK_Venues_VenueAddress_VenueAddressId",
                        column: x => x.VenueAddressId,
                        principalSchema: "Venue",
                        principalTable: "VenueAddress",
                        principalColumn: "VenueAddressId");
                    table.ForeignKey(
                        name: "FK_Venues_VenueCityCodes_VenueCityCodeId",
                        column: x => x.VenueCityCodeId,
                        principalSchema: "Venue",
                        principalTable: "VenueCityCodes",
                        principalColumn: "VenueCityCodeId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Events_VenueId",
                schema: "Event",
                table: "Events",
                column: "VenueId");

            migrationBuilder.CreateIndex(
                name: "IX_VenueAddress_VenueId",
                schema: "Venue",
                table: "VenueAddress",
                column: "VenueId");

            migrationBuilder.CreateIndex(
                name: "IX_Venues_VenueAddressId",
                schema: "Venue",
                table: "Venues",
                column: "VenueAddressId");

            migrationBuilder.CreateIndex(
                name: "IX_Venues_VenueCityCodeId",
                schema: "Venue",
                table: "Venues",
                column: "VenueCityCodeId");

            migrationBuilder.AddForeignKey(
                name: "FK_Events_Venues_VenueId",
                schema: "Event",
                table: "Events",
                column: "VenueId",
                principalSchema: "Venue",
                principalTable: "Venues",
                principalColumn: "VenueId");

            migrationBuilder.AddForeignKey(
                name: "FK_VenueAddress_Venues_VenueId",
                schema: "Venue",
                table: "VenueAddress",
                column: "VenueId",
                principalSchema: "Venue",
                principalTable: "Venues",
                principalColumn: "VenueId",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_VenueAddress_Venues_VenueId",
                schema: "Venue",
                table: "VenueAddress");

            migrationBuilder.DropTable(
                name: "Events",
                schema: "Event");

            migrationBuilder.DropTable(
                name: "Venues",
                schema: "Venue");

            migrationBuilder.DropTable(
                name: "VenueAddress",
                schema: "Venue");

            migrationBuilder.DropTable(
                name: "VenueCityCodes",
                schema: "Venue");
        }
    }
}
