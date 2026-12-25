using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Modules.Cricket.Application.Services;
using GamingBackend.Shared.Common.Exceptions;
using Moq;

namespace GamingBackend.Cricket.Tests;

/// <summary>The lock times and the marking are checked in database/tests/predictions_test.sql.</summary>
public class PredictionServiceTests
{
    private readonly Mock<IMatchService> _matches = new();
    private readonly Mock<IPredictionRepository> _predictions = new();
    private readonly PredictionService _service;

    public PredictionServiceTests()
    {
        _matches.Setup(m => m.GetMatchAsync(7)).ReturnsAsync(new GameMatchDto { Id = 7 });
        _matches.Setup(m => m.GetMatchAsync(8)).ThrowsAsync(new NotFoundException("Match not found."));
        _predictions.Setup(p => p.GetAsync(5, 7)).ReturnsAsync((
            new QuestionDto { IsOpen = true, Answer = new AnswerDto { TeamId = 1 } }, new QuestionDto()));
        _service = new PredictionService(_matches.Object, _predictions.Object);
    }

    [Fact]
    public async Task Get_ReturnsTheMatchWithBothQuestions()
    {
        var predictions = await _service.GetAsync(5, 7);
        Assert.Equal(7, predictions.Match.Id);
        Assert.True(predictions.Winner.IsOpen);
        Assert.Equal(1, predictions.Winner.Answer?.TeamId);
        Assert.Null(predictions.Toss.Answer);
    }

    [Fact]
    public async Task Get_RefusesAnUnknownMatch()
    {
        await Assert.ThrowsAsync<NotFoundException>(() => _service.GetAsync(5, 8));
    }

    [Theory]
    [InlineData(1L, null)]
    [InlineData(null, 2L)]
    [InlineData(1L, 2L)]
    public async Task Save_AcceptsOneOrBothAnswers(long? winner, long? toss)
    {
        var request = new SavePredictionsRequest { WinnerTeamId = winner, TossTeamId = toss };
        var saved = await _service.SaveAsync(5, 7, request);
        _predictions.Verify(p => p.SaveAsync(5, 7, request), Times.Once);
        Assert.Equal(1, saved.Winner.Answer?.TeamId);
    }

    [Fact]
    public async Task Save_NeedsAnAnswer()
    {
        var error = await Assert.ThrowsAsync<ValidationAppException>(() => _service.SaveAsync(5, 7, new SavePredictionsRequest()));
        Assert.Equal("Choose a team first.", error.Message);
        _predictions.Verify(p => p.SaveAsync(It.IsAny<long>(), It.IsAny<long>(), It.IsAny<SavePredictionsRequest>()), Times.Never);
    }

    [Fact]
    public async Task Leaderboard_AsksForTheTop100()
    {
        _predictions.Setup(p => p.GetLeaderboardAsync(5, 100))
            .ReturnsAsync((250, new List<LeaderboardRowDto> { new() { Rank = 1, Name = "Asha", Points = 40 } }));
        var board = await _service.GetLeaderboardAsync(5);
        Assert.Equal(250, board.Joined);
        Assert.Equal("Asha", Assert.Single(board.Rows).Name);
    }
}
