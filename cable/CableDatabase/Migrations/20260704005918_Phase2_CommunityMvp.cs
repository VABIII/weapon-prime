using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CableDatabase.Migrations
{
    /// <inheritdoc />
    public partial class Phase2_CommunityMvp : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "Community");

            migrationBuilder.AddColumn<string>(
                name: "DisplayName",
                schema: "Auth",
                table: "Users",
                type: "character varying(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Boards",
                schema: "Community",
                columns: table => new
                {
                    BoardId = table.Column<Guid>(type: "uuid", nullable: false),
                    ScopeType = table.Column<int>(type: "integer", nullable: false),
                    VenueGuid = table.Column<Guid>(type: "uuid", nullable: true),
                    EventId = table.Column<int>(type: "integer", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Boards", x => x.BoardId);
                });

            migrationBuilder.CreateTable(
                name: "ModerationReports",
                schema: "Community",
                columns: table => new
                {
                    ReportId = table.Column<Guid>(type: "uuid", nullable: false),
                    ReporterUserId = table.Column<Guid>(type: "uuid", nullable: false),
                    TargetType = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    TargetId = table.Column<Guid>(type: "uuid", nullable: false),
                    Reason = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    Status = table.Column<int>(type: "integer", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ModerationReports", x => x.ReportId);
                    table.ForeignKey(
                        name: "FK_ModerationReports_Users_ReporterUserId",
                        column: x => x.ReporterUserId,
                        principalSchema: "Auth",
                        principalTable: "Users",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "UserMedia",
                schema: "Community",
                columns: table => new
                {
                    MediaId = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    ObjectKey = table.Column<string>(type: "character varying(512)", maxLength: 512, nullable: false),
                    FileName = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                    ContentType = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: true),
                    Bucket = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: false),
                    AttachedPostId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserMedia", x => x.MediaId);
                    table.ForeignKey(
                        name: "FK_UserMedia_Users_UserId",
                        column: x => x.UserId,
                        principalSchema: "Auth",
                        principalTable: "Users",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "BoardPosts",
                schema: "Community",
                columns: table => new
                {
                    PostId = table.Column<Guid>(type: "uuid", nullable: false),
                    BoardId = table.Column<Guid>(type: "uuid", nullable: false),
                    AuthorUserId = table.Column<Guid>(type: "uuid", nullable: false),
                    ParentPostId = table.Column<Guid>(type: "uuid", nullable: true),
                    Body = table.Column<string>(type: "character varying(8000)", maxLength: 8000, nullable: false),
                    IsDeleted = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BoardPosts", x => x.PostId);
                    table.ForeignKey(
                        name: "FK_BoardPosts_BoardPosts_ParentPostId",
                        column: x => x.ParentPostId,
                        principalSchema: "Community",
                        principalTable: "BoardPosts",
                        principalColumn: "PostId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_BoardPosts_Boards_BoardId",
                        column: x => x.BoardId,
                        principalSchema: "Community",
                        principalTable: "Boards",
                        principalColumn: "BoardId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_BoardPosts_Users_AuthorUserId",
                        column: x => x.AuthorUserId,
                        principalSchema: "Auth",
                        principalTable: "Users",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "PostMedia",
                schema: "Community",
                columns: table => new
                {
                    PostMediaId = table.Column<Guid>(type: "uuid", nullable: false),
                    PostId = table.Column<Guid>(type: "uuid", nullable: false),
                    MediaId = table.Column<Guid>(type: "uuid", nullable: false),
                    ObjectKey = table.Column<string>(type: "character varying(512)", maxLength: 512, nullable: false),
                    ContentType = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PostMedia", x => x.PostMediaId);
                    table.ForeignKey(
                        name: "FK_PostMedia_BoardPosts_PostId",
                        column: x => x.PostId,
                        principalSchema: "Community",
                        principalTable: "BoardPosts",
                        principalColumn: "PostId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_PostMedia_UserMedia_MediaId",
                        column: x => x.MediaId,
                        principalSchema: "Community",
                        principalTable: "UserMedia",
                        principalColumn: "MediaId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_BoardPosts_AuthorUserId",
                schema: "Community",
                table: "BoardPosts",
                column: "AuthorUserId");

            migrationBuilder.CreateIndex(
                name: "IX_BoardPosts_BoardId_CreatedAt",
                schema: "Community",
                table: "BoardPosts",
                columns: new[] { "BoardId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_BoardPosts_ParentPostId",
                schema: "Community",
                table: "BoardPosts",
                column: "ParentPostId");

            migrationBuilder.CreateIndex(
                name: "IX_Boards_ScopeType_EventId",
                schema: "Community",
                table: "Boards",
                columns: new[] { "ScopeType", "EventId" },
                unique: true,
                filter: "\"EventId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Boards_ScopeType_VenueGuid",
                schema: "Community",
                table: "Boards",
                columns: new[] { "ScopeType", "VenueGuid" },
                unique: true,
                filter: "\"VenueGuid\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_ModerationReports_ReporterUserId",
                schema: "Community",
                table: "ModerationReports",
                column: "ReporterUserId");

            migrationBuilder.CreateIndex(
                name: "IX_ModerationReports_Status",
                schema: "Community",
                table: "ModerationReports",
                column: "Status");

            migrationBuilder.CreateIndex(
                name: "IX_ModerationReports_TargetType_TargetId",
                schema: "Community",
                table: "ModerationReports",
                columns: new[] { "TargetType", "TargetId" });

            migrationBuilder.CreateIndex(
                name: "IX_PostMedia_MediaId",
                schema: "Community",
                table: "PostMedia",
                column: "MediaId");

            migrationBuilder.CreateIndex(
                name: "IX_PostMedia_PostId",
                schema: "Community",
                table: "PostMedia",
                column: "PostId");

            migrationBuilder.CreateIndex(
                name: "IX_UserMedia_UserId",
                schema: "Community",
                table: "UserMedia",
                column: "UserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ModerationReports",
                schema: "Community");

            migrationBuilder.DropTable(
                name: "PostMedia",
                schema: "Community");

            migrationBuilder.DropTable(
                name: "BoardPosts",
                schema: "Community");

            migrationBuilder.DropTable(
                name: "UserMedia",
                schema: "Community");

            migrationBuilder.DropTable(
                name: "Boards",
                schema: "Community");

            migrationBuilder.DropColumn(
                name: "DisplayName",
                schema: "Auth",
                table: "Users");
        }
    }
}
