namespace CableApi.Auth;

public static class CableScopes
{
    public const string IngestWrite = "ingest:write";
    public const string VenuesAutomationWrite = "venues:automation:write";
    public const string OpsRead = "ops:read";
    public const string UsersManage = "users:manage";
    public const string BoardsRead = "boards:read";
    public const string BoardsWrite = "boards:write";
    public const string DmRead = "dm:read";
    public const string DmWrite = "dm:write";
    public const string MediaUpload = "media:upload";

    public static readonly IReadOnlyList<string> All =
    [
        IngestWrite,
        VenuesAutomationWrite,
        OpsRead,
        UsersManage,
        BoardsRead,
        BoardsWrite,
        DmRead,
        DmWrite,
        MediaUpload
    ];

    public static readonly IReadOnlyList<string> AdminDefaults = All;

    public static readonly IReadOnlyList<string> MercuryServiceAccountDefaults = [IngestWrite];

    public static readonly IReadOnlyList<string> CommunityUserDefaults =
        [BoardsRead, BoardsWrite, DmRead, DmWrite, MediaUpload];
}

public static class CablePolicies
{
    public const string IngestWrite = "IngestWrite";
    public const string VenuesAutomationWrite = "VenuesAutomationWrite";
    public const string OpsRead = "OpsRead";
    public const string MediaUpload = "MediaUpload";
    public const string BoardsWrite = "BoardsWrite";
    public const string DmRead = "DmRead";
    public const string DmWrite = "DmWrite";
}
