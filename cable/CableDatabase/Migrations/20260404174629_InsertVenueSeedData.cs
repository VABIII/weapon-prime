using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CableDatabase.Migrations
{
    /// <inheritdoc />
    public partial class InsertVenueSeedData : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<Guid>(
                name: "VenueGuid",
                schema: "Venue",
                table: "Venues",
                type: "uuid",
                nullable: false,
                defaultValueSql: "gen_random_uuid()",
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.InsertData(
                schema: "Venue",
                table: "VenueCityCodes",
                columns: new[] { "VenueCityCode", "VenueCityName", "IsActive" },
                values: new object[,]
                {
                    { "UKWN", "Unknown", true },
                    { "CHAT", "Chattanooga", true },
                    { "HSVL", "Huntsville", true },
                    { "BHAM", "Birmingham", true }
                });

            // Venue rows: order matches apollo/src/routes (App.jsx). VenueGuid from DB default.
            migrationBuilder.InsertData(
                schema: "Venue",
                table: "Venues",
                columns: new[]
                {
                    "VenueName", "VenueImgSrc", "VenueImgAlt", "VenuePhone", "VenueCityCodeId"
                },
                values: new object[,]
                {
                    {
                        "The Signal", "/signal_bg_img.gif", "Visit The Signal", "(423) 498-4700", 2
                    },
                    {
                        "Barking Legs Theater", "/barking_legs_2.jpg", "Visit The Barking Legs Theater",
                        "(423) 541-5300", 2
                    },
                    {
                        "Barrelhouse Ballroom", "/barrelhouse.jpg", "Visit Barrelhouse Ballroom",
                        "(423) 541-5300", 2
                    },
                    {
                        "Soldiers and Sailors Memorial Auditorium", "/memorial_bg_img.jpg",
                        "Visit Memorial Auditorium", "(423) 757-5580", 2
                    },
                    {
                        "The Walker Theatre", "/walker_theatre_bg_img.jpg", "Visit The Walker",
                        "(423) 757-5580", 2
                    },
                    {
                        "The Tivoli Theatre", "/tivoli_theatre_bg_img.jpg", "Visit The Tivoli",
                        "(423) 757-5580", 2
                    },
                    {
                        "The Caverns", "/caverns.jpg", "Visit The Caverns", "(931) 516-9724", 2
                    }
                });

            // FK VenueId assumes identity 1..7 in the same order as venue inserts above (empty Venues table).
            migrationBuilder.InsertData(
                schema: "Venue",
                table: "VenueAddress",
                columns: new[] { "VenueId", "Street", "City", "State", "ZipCode", "DirectionsUrl" },
                values: new object[,]
                {
                    {
                        1, "21 Choo Choo Ave", "Chattanooga", "TN", "37402",
                        "https://www.google.com/maps?sca_esv=519e96c50f78252e&sxsrf=ADLYWIJVKAFjg6pKeHPjyHkNSjpsHGAiKw:1736278875558&gs_lp=Egxnd3Mtd2l6LXNlcnAiC3RoZSBzaWduYWwgKgIIADIOEC4YgAQYxwEYjgUYrwEyDRAuGIAEGLEDGEMYigUyBRAAGIAEMhAQABiABBixAxhDGIMBGIoFMhAQABiABBixAxhDGIMBGIoFMhAQLhiABBixAxhDGIMBGIoFMgoQLhiABBhDGIoFMgoQABiABBhDGIoFMgUQABiABDIFEAAYgAQyHRAuGIAEGMcBGI4FGK8BGJcFGNwEGN4EGOAE2AEBSJoMUPABWPABcAF4AZABAJgBb6ABb6oBAzAuMbgBAcgBAPgBAZgCA6AC3wrCAgoQABiwAxjWBBhHwgINEAAYgAQYsAMYQxiKBcICGRAuGIAEGLADGEMYxwEYyAMYigUYrwHYAQHCAhMQLhiABBiwAxhDGMgDGIoF2AEBmAMAiAYBkAYRugYGCAEQARgIkgcHMS4xLjctMaAHhQ8&um=1&ie=UTF-8&fb=1&gl=us&sa=X&geocode=KUU4FbkqXGCIMerlej_bWcyz&daddr=21+Choo+Choo+Ave,+Chattanooga,+TN+37402"
                    },
                    {
                        2, "1501 Long St", "Chattanooga", "TN", "37408",
                        "https://www.google.com/maps/place/Barrelhouse+Ballroom/@35.0363136,-85.308675,17z/data=!3m1!4b1!4m6!3m5!1s0x88605d501ab2be7b:0x4e984e1fb4ba2008!8m2!3d35.0363136!4d-85.308675!16s%2Fg%2F11s4_sbrqf?entry=ttu&g_ep=EgoyMDI1MDIwMy4wIKXMDSoASAFQAw%3D%3D"
                    },
                    {
                        3, "1501 Long St", "Chattanooga", "TN", "37408",
                        "https://www.google.com/maps/place/Barrelhouse+Ballroom/@35.0363136,-85.308675,17z/data=!3m1!4b1!4m6!3m5!1s0x88605d501ab2be7b:0x4e984e1fb4ba2008!8m2!3d35.0363136!4d-85.308675!16s%2Fg%2F11s4_sbrqf?entry=ttu&g_ep=EgoyMDI1MDIwMy4wIKXMDSoASAFQAw%3D%3D"
                    },
                    {
                        4, "399 McCallie Ave", "Chattanooga", "TN", "37402",
                        "https://www.google.com/maps/dir//399+McCallie+Ave,+Chattanooga,+TN+37402/@35.0476938,-85.3881343,12z/data=!4m8!4m7!1m0!1m5!1m1!1s0x88605e65262dc6d7:0x30e7f24c45806a6e!2m2!1d-85.3056094!2d35.0476272?entry=ttu&g_ep=EgoyMDI1MDEwNi4wIKXMDSoJLDEwMjExMjMzSAFQAw%3D%3D"
                    },
                    {
                        5, "399 McCallie Ave", "Chattanooga", "TN", "37402",
                        "https://www.google.com/maps/dir//399+McCallie+Ave,+Chattanooga,+TN+37402/@35.0476938,-85.3881343,12z/data=!4m8!4m7!1m0!1m5!1m1!1s0x88605e65262dc6d7:0x30e7f24c45806a6e!2m2!1d-85.3056094!2d35.0476272?entry=ttu&g_ep=EgoyMDI1MDEwNi4wIKXMDSoJLDEwMjExMjMzSAFQAw%3D%3D"
                    },
                    {
                        6, "709 Broad St.", "Chattanooga", "TN", "37402",
                        "https://www.google.com/maps/dir//399+McCallie+Ave,+Chattanooga,+TN+37402/@35.0476938,-85.3881343,12z/data=!4m8!4m7!1m0!1m5!1m1!1s0x88605e65262dc6d7:0x30e7f24c45806a6e!2m2!1d-85.3056094!2d35.0476272?entry=ttu&g_ep=EgoyMDI1MDEwNi4wIKXMDSoJLDEwMjExMjMzSAFQAw%3D%3D"
                    },
                    {
                        7, "555 Charlie Roberts Rd", "Pelham", "TN", "37366",
                        "https://www.google.com/maps/place/The+Caverns/@35.3316993,-85.8275488,17z/data=!3m1!4b1!4m6!3m5!1s0x886111c310305bb7:0x46316643965b270a!8m2!3d35.3316993!4d-85.8249739!16s%2Fg%2F11f31rtsmc?entry=ttu&g_ep=EgoyMDI1MDEyNi4wIKXMDSoASAFQAw%3D%3D"
                    }
                });

            for (var i = 1; i <= 7; i++)
            {
                migrationBuilder.UpdateData(
                    schema: "Venue",
                    table: "Venues",
                    keyColumn: "VenueId",
                    keyValue: i,
                    column: "VenueAddressId",
                    value: i);
            }
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            for (var i = 1; i <= 7; i++)
            {
                migrationBuilder.UpdateData(
                    schema: "Venue",
                    table: "Venues",
                    keyColumn: "VenueId",
                    keyValue: i,
                    column: "VenueAddressId",
                    value: null);
            }

            for (var i = 7; i >= 1; i--)
            {
                migrationBuilder.DeleteData(
                    schema: "Venue",
                    table: "VenueAddress",
                    keyColumn: "VenueAddressId",
                    keyValue: i);
            }

            for (var i = 7; i >= 1; i--)
            {
                migrationBuilder.DeleteData(
                    schema: "Venue",
                    table: "Venues",
                    keyColumn: "VenueId",
                    keyValue: i);
            }

            for (var i = 4; i >= 1; i--)
            {
                migrationBuilder.DeleteData(
                    schema: "Venue",
                    table: "VenueCityCodes",
                    keyColumn: "VenueCityCodeId",
                    keyValue: i);
            }

            migrationBuilder.AlterColumn<Guid>(
                name: "VenueGuid",
                schema: "Venue",
                table: "Venues",
                type: "uuid",
                nullable: false,
                oldClrType: typeof(Guid),
                oldType: "uuid");
        }
    }
}
