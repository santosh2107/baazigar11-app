using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Shared.Common.Exceptions;

namespace GamingBackend.Modules.Cricket.Application.Services;

public interface IResultService
{
    Task<List<AdminMatchPlayerDto>> SaveAsync(long matchId, SaveResultRequest request);
    Task<AdminMatchDto> FinalizeAsync(long matchId);
    Task<LeaderboardDto> GetLeaderboardAsync(long matchId, long userId);
}

/// <summary>Checks typed stats. The points themselves are worked out in database/008_points_functions.sql.</summary>
public class ResultService : IResultService
{
    private const int LeaderboardSize = 100;
    private const int MaxStat = 999;

    private readonly IMatchService _matches;
    private readonly IResultRepository _results;

    public ResultService(IMatchService matches, IResultRepository results)
    {
        _matches = matches;
        _results = results;
    }

    public async Task<List<AdminMatchPlayerDto>> SaveAsync(long matchId, SaveResultRequest request)
    {
        var match = await _matches.GetMatchAsync(matchId);
        var names = (await _matches.GetMatchPlayersAsync(matchId)).ToDictionary(p => p.PlayerId, p => p.Name);

        if (request.Players.Any(p => !names.ContainsKey(p.PlayerId)))
            throw new ConflictException("The players of this match have changed. Reload the page and try again.");

        var problems = request.Players.SelectMany(p => FindProblems(p).Select(problem => $"{names[p.PlayerId]}: {problem}")).ToList();
        if (request.Players.DistinctBy(p => p.PlayerId).Count() != request.Players.Count)
            problems.Add("The same player is listed twice.");
        problems.AddRange(FindWinnerProblems("toss", match, request.TossWinnerId, request.NoToss));
        problems.AddRange(FindWinnerProblems("match", match, request.WinnerId, request.NoWinner));
        if (problems.Count > 0) throw new ValidationAppException("Some stats need fixing. Nothing was saved.", problems);

        await _results.SaveAsync(matchId, request);
        return await _matches.GetMatchPlayersAsync(matchId);
    }

    public async Task<AdminMatchDto> FinalizeAsync(long matchId)
    {
        await _results.FinalizeAsync(matchId);
        return await _matches.GetMatchAsync(matchId);
    }

    public async Task<LeaderboardDto> GetLeaderboardAsync(long matchId, long userId)
    {
        var match = await _matches.GetMatchAsync(matchId);
        var (joined, rows) = await _results.GetLeaderboardAsync(matchId, userId, LeaderboardSize);
        var hasRanks = match.Status is MatchStatus.Live or MatchStatus.Completed;
        return new LeaderboardDto { Joined = joined, Match = match, Rows = hasRanks ? rows : new List<LeaderboardRowDto>() };
    }

    private static IEnumerable<string> FindProblems(PlayerStatsInput stats)
    {
        var numbers = new[] { stats.Runs, stats.Fours, stats.Sixes, stats.Wickets, stats.Catches, stats.Stumpings, stats.RunOuts };
        if (numbers.Any(n => n is < 0 or > MaxStat))
        {
            yield return $"every number must be from 0 to {MaxStat}.";
            yield break;
        }

        if (!stats.Played && (stats.IsOut || numbers.Any(n => n > 0)))
            yield return "has stats but isn't marked as played. Tick \"Played\" first.";

        var boundaryRuns = stats.Fours * 4 + stats.Sixes * 6;
        if (boundaryRuns > stats.Runs)
            yield return $"the fours and sixes add up to {boundaryRuns} runs, but only {stats.Runs} runs are entered.";
    }

    private static IEnumerable<string> FindWinnerProblems(string what, GameMatchDto match, long? winnerId, bool none)
    {
        if (winnerId is not null && none)
            yield return $"Choose either a {what} winner or none, not both.";
        if (winnerId is not null && winnerId != match.TeamA.Id && winnerId != match.TeamB.Id)
            yield return $"The {what} winner must be one of this match's teams.";
    }
}
