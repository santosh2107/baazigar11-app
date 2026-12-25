using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Shared.Common.Exceptions;

namespace GamingBackend.Modules.Cricket.Application.Services;

/// <summary>
/// The rules are in the database: when a question closes in 006_match_functions.sql, and how answers are saved
/// and marked in 009_prediction_functions.sql.
/// </summary>
public class PredictionService : IPredictionService
{
    private readonly IMatchService _matches;
    private readonly IPredictionRepository _predictions;

    public PredictionService(IMatchService matches, IPredictionRepository predictions)
    {
        _matches = matches;
        _predictions = predictions;
    }

    public async Task<PredictionsDto> GetAsync(long userId, long matchId)
    {
        var match = await _matches.GetMatchAsync(matchId);
        var (winner, toss) = await _predictions.GetAsync(userId, matchId);
        return new PredictionsDto { Match = match, Winner = winner, Toss = toss };
    }

    public async Task<PredictionsDto> SaveAsync(long userId, long matchId, SavePredictionsRequest request)
    {
        if (request.WinnerTeamId is null && request.TossTeamId is null)
            throw new ValidationAppException("Choose a team first.");

        await _predictions.SaveAsync(userId, matchId, request);
        return await GetAsync(userId, matchId);
    }

    public async Task<PredictionLeaderboardDto> GetLeaderboardAsync(long userId)
    {
        var (joined, rows) = await _predictions.GetLeaderboardAsync(userId, LeaderboardDto.MaxRows);
        return new PredictionLeaderboardDto { Joined = joined, Rows = rows };
    }
}
