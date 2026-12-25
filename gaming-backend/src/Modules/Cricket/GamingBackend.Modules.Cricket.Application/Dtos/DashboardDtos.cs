namespace GamingBackend.Modules.Cricket.Application.Dtos;

/// <summary>The numbers on the admin dashboard. Players are accounts with the Player role, without deleted ones.</summary>
public class DashboardDto
{
    public int Players { get; set; }
    public int NewPlayersToday { get; set; }
    public int BlockedPlayers { get; set; }
    /// <summary>Matches that start today and are not cancelled.</summary>
    public int MatchesToday { get; set; }
    public int LiveMatches { get; set; }
    public int TeamsCreated { get; set; }
    /// <summary>Prediction answers, one per question.</summary>
    public int PredictionsMade { get; set; }
    /// <summary>Null until the cricket API has synced once.</summary>
    public DateTime? LastSyncAtUtc { get; set; }
    public bool? LastSyncSucceeded { get; set; }
}
