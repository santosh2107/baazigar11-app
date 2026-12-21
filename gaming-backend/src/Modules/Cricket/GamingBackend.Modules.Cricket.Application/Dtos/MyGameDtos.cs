namespace GamingBackend.Modules.Cricket.Application.Dtos;

/// <summary>Points and rank are null before the match starts, and when it was cancelled.</summary>
public class MyGameTeamDto
{
    public decimal? Points { get; set; }
    public int? Rank { get; set; }
}

/// <summary>What a player has in one match. Everything except the match can be null, but never all of it.</summary>
public class MyGameDto
{
    public GameMatchDto Match { get; set; } = new();
    public MyGameTeamDto? Team { get; set; }
    public AnswerDto? Winner { get; set; }
    public AnswerDto? Toss { get; set; }
}
