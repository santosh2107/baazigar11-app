namespace GamingBackend.Modules.Cricket.Application.Dtos;

/// <summary>Pending until the result is final. Void means the question had no answer, so it doesn't count.</summary>
public enum PredictionStatus
{
    Pending,
    Correct,
    Wrong,
    Void
}

/// <summary>The team a player chose for one question, and what that earned.</summary>
public class AnswerDto
{
    public long TeamId { get; set; }
    public PredictionStatus Status { get; set; }
    public int Points { get; set; }
}

public class QuestionDto
{
    public bool IsOpen { get; set; }
    public DateTime LocksAtUtc { get; set; }
    /// <summary>Null when the player hasn't answered.</summary>
    public AnswerDto? Answer { get; set; }
}

/// <summary>Who wins the match, and who wins the toss.</summary>
public class PredictionsDto
{
    public GameMatchDto Match { get; set; } = new();
    public QuestionDto Winner { get; set; } = new();
    public QuestionDto Toss { get; set; } = new();
}

/// <summary>A question left out keeps the answer it has.</summary>
public class SavePredictionsRequest
{
    public long? WinnerTeamId { get; set; }
    public long? TossTeamId { get; set; }
}

/// <summary>Prediction points over all matches.</summary>
public class PredictionLeaderboardDto
{
    /// <summary>How many players have at least one correct or wrong answer.</summary>
    public int Joined { get; set; }
    public List<LeaderboardRowDto> Rows { get; set; } = new();
}
