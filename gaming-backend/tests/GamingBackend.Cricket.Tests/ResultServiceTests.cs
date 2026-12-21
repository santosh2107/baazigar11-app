using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Modules.Cricket.Application.Services;
using GamingBackend.Shared.Common.Exceptions;
using Moq;

namespace GamingBackend.Cricket.Tests;

public class ResultServiceTests
{
    private readonly Mock<IMatchService> _matches = new();
    private readonly Mock<IResultRepository> _results = new();
    private readonly AdminMatchDto _match = new()
    {
        Id = 7,
        Status = MatchStatus.Live,
        TeamA = new MatchTeamDto { Id = 1, Name = "India" },
        TeamB = new MatchTeamDto { Id = 2, Name = "Australia" }
    };
    private readonly ResultService _service;

    public ResultServiceTests()
    {
        _matches.Setup(m => m.GetMatchAsync(7)).ReturnsAsync(_match);
        _matches.Setup(m => m.GetMatchPlayersAsync(7)).ReturnsAsync(new List<AdminMatchPlayerDto>
        {
            new() { PlayerId = 10, Name = "Virat Kohli" },
            new() { PlayerId = 11, Name = "Pat Cummins" }
        });
        _results.Setup(r => r.GetLeaderboardAsync(7, 5, 100))
            .ReturnsAsync((2, new List<LeaderboardRowDto> { new() { Rank = 1, Name = "Asha", Points = 10 } }));
        _service = new ResultService(_matches.Object, _results.Object);
    }

    private static PlayerStatsInput Stats(int runs = 0, int fours = 0, int sixes = 0, bool played = true, int wickets = 0, bool isOut = false) =>
        new() { PlayerId = 10, Played = played, Runs = runs, Fours = fours, Sixes = sixes, Wickets = wickets, IsOut = isOut };

    private static SaveResultRequest Result(params PlayerStatsInput[] players) => new() { Players = players.ToList() };

    private async Task<List<string>> Problems(SaveResultRequest request)
    {
        var error = await Assert.ThrowsAsync<ValidationAppException>(() => _service.SaveAsync(7, request));
        _results.Verify(r => r.SaveAsync(It.IsAny<long>(), It.IsAny<SaveResultRequest>()), Times.Never);
        return error.Errors;
    }

    [Fact]
    public async Task Save_AcceptsRunsMadeOnlyOfBoundaries()
    {
        await _service.SaveAsync(7, Result(Stats(runs: 14, fours: 2, sixes: 1)));
        _results.Verify(r => r.SaveAsync(7, It.IsAny<SaveResultRequest>()), Times.Once);
    }

    [Fact]
    public async Task Save_RefusesMoreBoundariesThanRuns()
    {
        Assert.Equal("Virat Kohli: the fours and sixes add up to 12 runs, but only 10 runs are entered.",
            Assert.Single(await Problems(Result(Stats(runs: 10, fours: 3)))));
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(1000)]
    public async Task Save_RefusesImpossibleNumbers(int wickets)
    {
        Assert.Contains("from 0 to 999", Assert.Single(await Problems(Result(Stats(wickets: wickets)))));
    }

    [Theory]
    [InlineData(5, false)]
    [InlineData(0, true)]
    public async Task Save_AsksToTickPlayed(int runs, bool isOut)
    {
        Assert.Contains("Tick \"Played\"", Assert.Single(await Problems(Result(Stats(runs: runs, isOut: isOut, played: false)))));
    }

    [Fact]
    public async Task Save_RefusesTheSamePlayerTwice()
    {
        Assert.Contains("listed twice", Assert.Single(await Problems(Result(Stats(), Stats()))));
    }

    [Fact]
    public async Task Save_ChecksTossAndWinner()
    {
        Assert.Contains("toss winner must be one of", Assert.Single(await Problems(new SaveResultRequest { TossWinnerId = 99 })));
        Assert.Contains("not both", Assert.Single(await Problems(new SaveResultRequest { WinnerId = 1, NoWinner = true })));
    }

    [Fact]
    public async Task Save_RefusesAPlayerWhoIsNotInTheMatch()
    {
        await Assert.ThrowsAsync<ConflictException>(() => _service.SaveAsync(7, Result(new PlayerStatsInput { PlayerId = 99 })));
    }

    [Theory]
    [InlineData(MatchStatus.Upcoming, 0)]
    [InlineData(MatchStatus.Live, 1)]
    [InlineData(MatchStatus.Completed, 1)]
    [InlineData(MatchStatus.Cancelled, 0)]
    public async Task Leaderboard_ShowsRanksOnlyOnceTheMatchHasStarted(MatchStatus status, int rows)
    {
        _match.Status = status;
        var board = await _service.GetLeaderboardAsync(7, 5);
        Assert.Equal(2, board.Joined);
        Assert.Equal(rows, board.Rows.Count);
    }
}
