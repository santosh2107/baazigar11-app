namespace GamingBackend.Shared.Common.Constants;

public static class RoleNames
{
    public const string SuperAdmin = "SuperAdmin";
    public const string GameManager = "GameManager";
    public const string SupportExecutive = "SupportExecutive";
    public const string Player = "Player";

    public static readonly string[] All = { SuperAdmin, GameManager, SupportExecutive, Player };
    public static readonly string[] AdminRoles = { SuperAdmin, GameManager, SupportExecutive };
}
