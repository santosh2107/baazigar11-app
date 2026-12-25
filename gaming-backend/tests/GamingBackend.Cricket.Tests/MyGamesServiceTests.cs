using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Modules.Cricket.Application.Services;
using Moq;

namespace GamingBackend.Cricket.Tests;

public class MyGamesServiceTests
{
    private readonly Mock<IMatchRepository> _matches = new();
    private readonly Mock<IMyGamesRepository> _games = new();
    private readonly MyGamesService _service;

    public MyGamesServiceTests()
    {
        _service = new MyGamesService(_matches.Object, _games.Object);
    }

    private void HasGames(params long[] matchIds) => _games.Setup(g => g.GetAsync(5, 100))
        .ReturnsAsync(matchIds.Select(id => new MyGameDto { Match = new GameMatchDto { Id = id } }).ToList());

    [Fact]
    public async Task Get_KeepsTheOrderAndFillsInEachMatch()
    {
        HasGames(9, 3, 7);
        _matches.Setup(m => m.GetMatchesAsync(new long[] { 9, 3, 7 })).ReturnsAsync(new List<GameMatchDto>
        {
            new() { Id = 3, Venue = "three" }, new() { Id = 7, Venue = "seven" }, new() { Id = 9, Venue = "nine" }
        });
        Assert.Equal(new[] { "nine", "three", "seven" }, (await _service.GetAsync(5)).Select(g => g.Match.Venue));
    }

    [Fact]
    public async Task Get_IsEmptyForANewPlayer()
    {
        HasGames();
        Assert.Empty(await _service.GetAsync(5));
        _matches.VerifyNoOtherCalls();
    }
}
