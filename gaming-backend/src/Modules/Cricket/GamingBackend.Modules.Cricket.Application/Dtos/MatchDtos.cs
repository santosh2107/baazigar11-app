using System.ComponentModel.DataAnnotations;
using GamingBackend.Shared.Common.Validation;

namespace GamingBackend.Modules.Cricket.Application.Dtos;

/// <summary>Player roles, stored as WK, BAT, AR and BOWL.</summary>
public enum PlayerRole
{
    WK,
    BAT,
    AR,
    BOWL
}

public class MatchTeamDto
{
    public long Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string ShortName { get; set; } = string.Empty;
}

/// <summary>A match as stored in our database (see vw_matches). MatchDto is what a data provider returns.</summary>
public class GameMatchDto
{
    public long Id { get; set; }
    public string Title => $"{TeamA.Name} vs {TeamB.Name}";
    public string Format { get; set; } = string.Empty;
    public MatchTeamDto TeamA { get; set; } = new();
    public MatchTeamDto TeamB { get; set; } = new();
    public DateTime StartTimeUtc { get; set; }
    public MatchStatus Status { get; set; }
    public string? ScoreSummary { get; set; }
    public string Venue { get; set; } = string.Empty;
    public long? TossWinnerId { get; set; }
    public long? WinnerId { get; set; }
    /// <summary>The admin confirmed there was no toss or winner. A null id alone means "not entered yet".</summary>
    public bool NoToss { get; set; }
    public bool NoWinner { get; set; }
    public bool IsFinal { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
    /// <summary>True once both sides have enough players to pick a fantasy team from.</summary>
    public bool SquadsReady { get; set; }
}

public class AdminMatchDto : GameMatchDto
{
    public int TeamAPlayers { get; set; }
    public int TeamBPlayers { get; set; }
    public int UserTeams { get; set; }
    public int Predictions { get; set; }
    /// <summary>True once the toss question has reached its lock. A later start time alone doesn't open it again.</summary>
    public bool TossClosed { get; set; }
}

public class MatchPlayerDto
{
    public long PlayerId { get; set; }
    public long TeamId { get; set; }
    public string Name { get; set; } = string.Empty;
    public PlayerRole Role { get; set; }
    public decimal Credits { get; set; }
    /// <summary>Null until the playing XI is announced.</summary>
    public bool? InPlayingXi { get; set; }
    public int Runs { get; set; }
    public int Fours { get; set; }
    public int Sixes { get; set; }
    public bool IsOut { get; set; }
    public int Wickets { get; set; }
    public int Catches { get; set; }
    public int Stumpings { get; set; }
    public int RunOuts { get; set; }
    public decimal Points { get; set; }
}

public class AdminMatchPlayerDto : MatchPlayerDto
{
    /// <summary>How many saved fantasy teams use this player. Above 0, the player can't be removed.</summary>
    public int PickedBy { get; set; }
}

public class TeamInput
{
    [Required(ErrorMessage = "Enter the team name."), StringLength(100, ErrorMessage = "The team name can have up to 100 characters.")]
    public string Name { get; set; } = string.Empty;

    [Required(ErrorMessage = "Enter the short name."), StringLength(10, ErrorMessage = "The short name can have up to 10 characters.")]
    public string ShortName { get; set; } = string.Empty;
}

public class CreateMatchRequest
{
    [Required]
    public TeamInput TeamA { get; set; } = new();

    [Required]
    public TeamInput TeamB { get; set; } = new();

    [Required(ErrorMessage = "Enter the format."), StringLength(20, ErrorMessage = "The format can have up to 20 characters.")]
    public string Format { get; set; } = string.Empty;

    [Required(ErrorMessage = "Enter the venue."), StringLength(150, ErrorMessage = "The venue can have up to 150 characters.")]
    public string Venue { get; set; } = string.Empty;

    [Required(ErrorMessage = "Enter the start time.")]
    public DateTimeOffset? StartTimeUtc { get; set; }

    /// <summary>Set after the admin confirms that a match starting in the past locks at once.</summary>
    public bool AllowPastStart { get; set; }
}

public class UpdateMatchRequest : CreateMatchRequest
{
    /// <summary>Null keeps the current status. Upcoming also restores a cancelled match.</summary>
    public MatchStatus? Status { get; set; }

    [StringLength(150, ErrorMessage = "The score can have up to 150 characters.")]
    public string? ScoreSummary { get; set; }

    /// <summary>Opens the closed toss question again after a delay. Only for a toss that hasn't been done yet.</summary>
    public bool ReopenToss { get; set; }
}

public class SquadPlayerInput
{
    /// <summary>Set for a player already in this match, so a rename doesn't create a second player.</summary>
    public long? PlayerId { get; set; }
    public long TeamId { get; set; }
    public string Name { get; set; } = string.Empty;
    public PlayerRole? Role { get; set; }
    public decimal? Credits { get; set; }
}

public class SaveMatchPlayersRequest
{
    [Required, NoEmptyEntries(ErrorMessage = "The player list has an empty entry.")]
    public List<SquadPlayerInput> Players { get; set; } = new();
}
