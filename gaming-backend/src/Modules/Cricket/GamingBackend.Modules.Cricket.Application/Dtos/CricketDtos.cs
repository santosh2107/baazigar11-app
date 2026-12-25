namespace GamingBackend.Modules.Cricket.Application.Dtos;

public enum MatchStatus
{
    Upcoming,
    Live,
    Completed,
    Cancelled
}

public class TeamDto
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string ShortName { get; set; } = string.Empty;
    public string LogoUrl { get; set; } = string.Empty;
}

public class PlayerDto
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string TeamId { get; set; } = string.Empty;
}

public class MatchDto
{
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Format { get; set; } = string.Empty;
    public TeamDto TeamA { get; set; } = new();
    public TeamDto TeamB { get; set; } = new();
    public DateTime StartTimeUtc { get; set; }
    public MatchStatus Status { get; set; }
    public string? ScoreSummary { get; set; }
    public string Venue { get; set; } = string.Empty;
}
