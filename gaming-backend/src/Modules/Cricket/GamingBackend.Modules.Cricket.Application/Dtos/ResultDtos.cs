using System.ComponentModel.DataAnnotations;
using GamingBackend.Shared.Common.Validation;

namespace GamingBackend.Modules.Cricket.Application.Dtos;

public class PlayerStatsInput
{
    public long PlayerId { get; set; }
    public bool Played { get; set; }
    public int Runs { get; set; }
    public int Fours { get; set; }
    public int Sixes { get; set; }
    public bool IsOut { get; set; }
    public int Wickets { get; set; }
    public int Catches { get; set; }
    public int Stumpings { get; set; }
    /// <summary>Direct hits only.</summary>
    public int RunOuts { get; set; }
}

public class SaveResultRequest
{
    [Required, NoEmptyEntries(ErrorMessage = "The player list has an empty entry.")]
    public List<PlayerStatsInput> Players { get; set; } = new();
    public long? TossWinnerId { get; set; }
    public bool NoToss { get; set; }
    public long? WinnerId { get; set; }
    public bool NoWinner { get; set; }
}

public class LeaderboardRowDto
{
    public int Rank { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Points { get; set; }
    public bool IsMe { get; set; }
}

public class LeaderboardDto
{
    /// <summary>Everyone's own row comes on top of this, if it is lower.</summary>
    public const int MaxRows = 100;

    /// <summary>How many users have a team for this match.</summary>
    public int Joined { get; set; }
    public GameMatchDto Match { get; set; } = new();
    /// <summary>Empty before the match starts and for a cancelled match.</summary>
    public List<LeaderboardRowDto> Rows { get; set; } = new();
}
