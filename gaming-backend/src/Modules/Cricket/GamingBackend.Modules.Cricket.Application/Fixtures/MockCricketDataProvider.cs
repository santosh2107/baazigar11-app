using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Fixtures;

/// <summary>
/// MOCK DATA — Sprint 1 placeholder only. Returns static fixtures so the mobile Home screen and
/// admin Match Management screen have something to render. Replace with a real
/// ICricketDataProvider implementation before any gaming module is considered complete.
/// </summary>
public class MockCricketDataProvider : ICricketDataProvider
{
    private static readonly TeamDto India = new() { Id = "t-ind", Name = "India", ShortName = "IND", LogoUrl = "https://placehold.co/64x64?text=IND" };
    private static readonly TeamDto Australia = new() { Id = "t-aus", Name = "Australia", ShortName = "AUS", LogoUrl = "https://placehold.co/64x64?text=AUS" };
    private static readonly TeamDto England = new() { Id = "t-eng", Name = "England", ShortName = "ENG", LogoUrl = "https://placehold.co/64x64?text=ENG" };
    private static readonly TeamDto SouthAfrica = new() { Id = "t-rsa", Name = "South Africa", ShortName = "RSA", LogoUrl = "https://placehold.co/64x64?text=RSA" };

    private static readonly List<MatchDto> Matches = new()
    {
        new MatchDto
        {
            Id = "m-1001", Title = "India vs Australia, 3rd ODI", Format = "ODI",
            TeamA = India, TeamB = Australia,
            StartTimeUtc = DateTime.UtcNow.AddHours(6), Status = MatchStatus.Upcoming,
            Venue = "Wankhede Stadium, Mumbai"
        },
        new MatchDto
        {
            Id = "m-1002", Title = "England vs South Africa, 2nd T20I", Format = "T20",
            TeamA = England, TeamB = SouthAfrica,
            StartTimeUtc = DateTime.UtcNow.AddMinutes(-40), Status = MatchStatus.Live,
            ScoreSummary = "ENG 142/4 (16.2 ov)", Venue = "Lord's, London"
        },
        new MatchDto
        {
            Id = "m-1003", Title = "India vs England, 1st Test, Day 4", Format = "Test",
            TeamA = India, TeamB = England,
            StartTimeUtc = DateTime.UtcNow.AddDays(-3), Status = MatchStatus.Completed,
            ScoreSummary = "India won by 6 wickets", Venue = "Eden Gardens, Kolkata"
        }
    };

    private static readonly List<PlayerDto> Players = new()
    {
        new PlayerDto { Id = "p-1", Name = "Virat Kohli", Role = "Batter", TeamId = "t-ind" },
        new PlayerDto { Id = "p-2", Name = "Jasprit Bumrah", Role = "Bowler", TeamId = "t-ind" },
        new PlayerDto { Id = "p-3", Name = "Pat Cummins", Role = "Bowler", TeamId = "t-aus" },
        new PlayerDto { Id = "p-4", Name = "Steve Smith", Role = "Batter", TeamId = "t-aus" }
    };

    public Task<List<MatchDto>> GetMatchesAsync(MatchStatus? status = null)
    {
        var result = status is null ? Matches : Matches.Where(m => m.Status == status).ToList();
        return Task.FromResult(result);
    }

    public Task<MatchDto?> GetMatchByIdAsync(string matchId)
    {
        return Task.FromResult(Matches.FirstOrDefault(m => m.Id == matchId));
    }

    public Task<List<PlayerDto>> GetPlayersByTeamAsync(string teamId)
    {
        return Task.FromResult(Players.Where(p => p.TeamId == teamId).ToList());
    }
}
