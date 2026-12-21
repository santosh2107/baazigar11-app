using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Modules.Cricket.Application.Services;
using GamingBackend.Shared.Common.Exceptions;
using Moq;

namespace GamingBackend.Cricket.Tests;

public class UserTeamServiceTests
{
    private const long TeamA = 1;
    private const long TeamB = 2;

    private readonly Mock<IMatchService> _matches = new();
    private readonly Mock<IUserTeamRepository> _teams = new();
    private readonly AdminMatchDto _match = new()
    {
        Id = 7,
        Status = MatchStatus.Upcoming,
        SquadsReady = true,
        TeamA = new MatchTeamDto { Id = TeamA, Name = "India" },
        TeamB = new MatchTeamDto { Id = TeamB, Name = "Australia" }
    };
    private readonly List<AdminMatchPlayerDto> _squad;
    private readonly UserTeamService _service;

    public UserTeamServiceTests()
    {
        // Ids 1-12 are India and 21-32 are Australia, with roles WK, BAT, AR, BOWL repeating. All cost 9.
        _squad = new[] { TeamA, TeamB }.SelectMany(team => Enumerable.Range(1, 12).Select(i => new AdminMatchPlayerDto
        {
            PlayerId = (team - 1) * 20 + i,
            TeamId = team,
            Name = $"Player {(team - 1) * 20 + i}",
            Role = (PlayerRole)((i - 1) % 4),
            Credits = 9
        })).ToList();

        _matches.Setup(m => m.GetMatchAsync(7)).ReturnsAsync(_match);
        _matches.Setup(m => m.GetMatchPlayersAsync(7)).ReturnsAsync(_squad);
        _teams.Setup(t => t.GetAsync(5, 7)).ReturnsAsync(new UserTeamDto());
        _teams.Setup(t => t.GetPlayerNamesAsync(It.IsAny<long[]>())).ReturnsAsync(new List<string>());
        _service = new UserTeamService(_matches.Object, _teams.Object);
    }

    private static long[] Ids(int fromA, int fromB) =>
        Enumerable.Range(1, fromA).Select(i => (long)i).Concat(Enumerable.Range(21, fromB).Select(i => (long)i)).ToArray();

    private static SaveUserTeamRequest Team(long[] ids, long captain = 1, long vice = 2) =>
        new() { PlayerIds = ids, CaptainId = captain, ViceCaptainId = vice };

    private void VerifySaved(Times times) =>
        _teams.Verify(t => t.SaveAsync(5, 7, It.IsAny<SaveUserTeamRequest>()), times);

    private async Task<List<string>> Problems(SaveUserTeamRequest team)
    {
        var error = await Assert.ThrowsAsync<ValidationAppException>(() => _service.SaveAsync(5, 7, team));
        VerifySaved(Times.Never());
        return error.Errors;
    }

    [Theory]
    [InlineData(6, 5)]
    [InlineData(7, 4)]
    [InlineData(4, 7)]
    public async Task Save_AcceptsAValidTeam(int fromA, int fromB)
    {
        await _service.SaveAsync(5, 7, Team(Ids(fromA, fromB)));
        VerifySaved(Times.Once());
    }

    [Theory]
    [InlineData(5, 5, "You have 10")]
    [InlineData(6, 6, "You have 12")]
    public async Task Save_NeedsExactly11(int fromA, int fromB, string expected)
    {
        Assert.Contains(await Problems(Team(Ids(fromA, fromB))), p => p.Contains(expected));
    }

    [Fact]
    public async Task Save_RefusesTheSamePlayerTwice()
    {
        var ids = Ids(6, 5);
        ids[10] = ids[0];
        Assert.Contains("The same player is chosen twice.", await Problems(Team(ids)));
    }

    [Theory]
    [InlineData(10, true)] // ten at 9 and one at 10 is exactly 100
    [InlineData(10.5, false)]
    public async Task Save_AllowsUpTo100Credits(double credits, bool allowed)
    {
        _squad[0].Credits = (decimal)credits;
        if (allowed)
        {
            await _service.SaveAsync(5, 7, Team(Ids(6, 5)));
            VerifySaved(Times.Once());
        }
        else
        {
            Assert.Equal("This team costs 100.5 credits. The limit is 100.", Assert.Single(await Problems(Team(Ids(6, 5)))));
        }
    }

    [Theory]
    [InlineData(PlayerRole.WK, "wicket-keeper")]
    [InlineData(PlayerRole.BAT, "batter")]
    [InlineData(PlayerRole.AR, "all-rounder")]
    [InlineData(PlayerRole.BOWL, "bowler")]
    public async Task Save_NeedsEveryRole(PlayerRole role, string name)
    {
        var other = role == PlayerRole.BAT ? PlayerRole.AR : PlayerRole.BAT;
        _squad.Where(p => p.Role == role).ToList().ForEach(p => p.Role = other);
        Assert.Equal($"Choose at least 1 {name}.", Assert.Single(await Problems(Team(Ids(6, 5)))));
    }

    [Fact]
    public async Task Save_AllowsAtMost7FromOneTeam()
    {
        Assert.Contains("You have 8 from India", Assert.Single(await Problems(Team(Ids(8, 3)))));
    }

    [Theory]
    [InlineData(0, 2, "Choose a captain")]
    [InlineData(1, 0, "Choose a vice-captain")]
    [InlineData(12, 2, "Choose a captain")] // in the match, but not in the team
    [InlineData(1, 1, "must be different")]
    public async Task Save_ChecksCaptains(long captain, long vice, string expected)
    {
        Assert.Contains(expected, Assert.Single(await Problems(Team(Ids(6, 5), captain, vice))));
    }

    [Fact]
    public async Task Save_ListsEveryBrokenRuleAtOnce()
    {
        // 10 players, 8 from one side, no captain and no vice-captain.
        Assert.Equal(4, (await Problems(Team(Ids(8, 2), 0, 0))).Count);
    }

    [Theory]
    [InlineData(MatchStatus.Live, true, "has started")]
    [InlineData(MatchStatus.Completed, true, "is over")]
    [InlineData(MatchStatus.Cancelled, true, "was cancelled")]
    [InlineData(MatchStatus.Upcoming, false, "not announced")]
    public async Task Save_RefusesAClosedMatchWithTheReason(MatchStatus status, bool squadsReady, string expected)
    {
        _match.Status = status;
        _match.SquadsReady = squadsReady;
        var error = await Assert.ThrowsAsync<ConflictException>(() => _service.SaveAsync(5, 7, Team(Ids(6, 5))));
        Assert.Contains(expected, error.Message);
        VerifySaved(Times.Never());
    }

    [Fact]
    public async Task Save_NamesAPlayerWhoLeftTheMatch()
    {
        _teams.Setup(t => t.GetPlayerNamesAsync(new long[] { 99 })).ReturnsAsync(new List<string> { "Virat Kohli" });
        var ids = Ids(6, 5);
        ids[10] = 99;
        var error = await Assert.ThrowsAsync<ConflictException>(() => _service.SaveAsync(5, 7, Team(ids)));
        Assert.Contains("Virat Kohli", error.Message);
        VerifySaved(Times.Never());
    }
}
