using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Modules.Cricket.Application.Services;
using GamingBackend.Shared.Common.Exceptions;
using Moq;

namespace GamingBackend.Cricket.Tests;

public class MatchServiceTests
{
    private const long India = 1;
    private const long Australia = 2;

    private readonly Mock<IMatchRepository> _repository = new();
    private readonly MatchService _service;

    public MatchServiceTests()
    {
        var match = new AdminMatchDto
        {
            Id = 7,
            TeamA = new MatchTeamDto { Id = India, Name = "India", ShortName = "IND" },
            TeamB = new MatchTeamDto { Id = Australia, Name = "Australia", ShortName = "AUS" }
        };
        _repository.Setup(r => r.GetMatchAsync(7)).ReturnsAsync(match);
        _repository.Setup(r => r.GetAdminMatchAsync(7)).ReturnsAsync(match);
        _service = new MatchService(_repository.Object);
    }

    private static CreateMatchRequest Match(string teamA = "India", string shortA = "IND") => new()
    {
        TeamA = new TeamInput { Name = teamA, ShortName = shortA },
        TeamB = new TeamInput { Name = "Australia", ShortName = "AUS" },
        Format = "T20",
        Venue = "Mumbai",
        StartTimeUtc = DateTimeOffset.UtcNow.AddDays(1)
    };

    private static SquadPlayerInput Player(string name, decimal? credits = 9, PlayerRole? role = PlayerRole.BAT, long team = India) =>
        new() { Name = name, Credits = credits, Role = role, TeamId = team };

    private Task<ValidationAppException> SaveFails(params SquadPlayerInput[] players) =>
        Assert.ThrowsAsync<ValidationAppException>(() =>
            _service.SaveMatchPlayersAsync(7, new SaveMatchPlayersRequest { Players = players.ToList() }));

    private void VerifyNothingSaved() =>
        _repository.Verify(r => r.SaveMatchPlayersAsync(It.IsAny<long>(), It.IsAny<IReadOnlyList<SquadPlayerInput>>()), Times.Never);

    [Fact]
    public async Task CreateMatch_CleansSpacesAndShortNames()
    {
        _repository.Setup(r => r.CreateMatchAsync(It.IsAny<CreateMatchRequest>())).ReturnsAsync(7);

        await _service.CreateMatchAsync(Match("  New   Zealand ", " nz "));

        _repository.Verify(r => r.CreateMatchAsync(It.Is<CreateMatchRequest>(m =>
            m.TeamA.Name == "New Zealand" && m.TeamA.ShortName == "NZ")));
    }

    [Theory]
    [InlineData("australia ", "IND")]
    [InlineData("India", "aus")]
    public async Task CreateMatch_RefusesTheSameTeamTwice(string teamA, string shortA)
    {
        await Assert.ThrowsAsync<ValidationAppException>(() => _service.CreateMatchAsync(Match(teamA, shortA)));
        _repository.Verify(r => r.CreateMatchAsync(It.IsAny<CreateMatchRequest>()), Times.Never);
    }

    [Fact]
    public async Task GetMatch_UnknownIdIsNotFound()
    {
        await Assert.ThrowsAsync<NotFoundException>(() => _service.GetMatchAsync(99));
        await Assert.ThrowsAsync<NotFoundException>(() => _service.GetMatchPlayersAsync(99));
        await Assert.ThrowsAsync<NotFoundException>(() => _service.GetAdminMatchAsync(99));
        await Assert.ThrowsAsync<NotFoundException>(() => _service.GetAdminMatchPlayersAsync(99));
    }

    [Fact]
    public async Task SavePlayers_UsesDefaultCreditsWhenEmpty()
    {
        await _service.SaveMatchPlayersAsync(7, new SaveMatchPlayersRequest { Players = { Player("Virat Kohli", credits: null) } });

        _repository.Verify(r => r.SaveMatchPlayersAsync(7,
            It.Is<IReadOnlyList<SquadPlayerInput>>(p => p.Single().Credits == MatchService.DefaultCredits)));
    }

    [Theory]
    [InlineData(4, true)]
    [InlineData(8.5, true)]
    [InlineData(12, true)]
    [InlineData(3.5, false)]
    [InlineData(12.5, false)]
    [InlineData(8.3, false)]
    [InlineData(8.25, false)]
    public async Task SavePlayers_ChecksCredits(double credits, bool allowed)
    {
        var player = Player("Virat Kohli", (decimal)credits);
        if (allowed)
        {
            await _service.SaveMatchPlayersAsync(7, new SaveMatchPlayersRequest { Players = { player } });
            return;
        }

        var error = await SaveFails(player);
        Assert.Contains("Virat Kohli: credits", error.Errors.Single());
        VerifyNothingSaved();
    }

    [Fact]
    public async Task SavePlayers_ListsEveryProblemAndSavesNothing()
    {
        var error = await SaveFails(
            Player("Good Player"),
            Player(" "),
            Player("No Role", role: null),
            Player("Other Team", team: 55),
            Player("good  player"));

        Assert.Equal(4, error.Errors.Count);
        VerifyNothingSaved();
    }

    [Fact]
    public async Task SavePlayers_AllowsTheSameNameInBothTeams()
    {
        await _service.SaveMatchPlayersAsync(7, new SaveMatchPlayersRequest
        {
            Players = { Player("Sam Smith"), Player("Sam Smith", team: Australia) }
        });

        _repository.Verify(r => r.SaveMatchPlayersAsync(7, It.Is<IReadOnlyList<SquadPlayerInput>>(p => p.Count == 2)));
    }

    [Fact]
    public async Task SavePlayers_LimitsSquadSize()
    {
        var error = await SaveFails(Enumerable.Range(1, 41).Select(i => Player($"Player {i}")).ToArray());
        Assert.Contains("India", error.Errors.Single());
    }
}
