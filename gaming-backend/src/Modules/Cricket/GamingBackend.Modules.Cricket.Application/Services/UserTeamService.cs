using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Shared.Common.Exceptions;

namespace GamingBackend.Modules.Cricket.Application.Services;

public interface IUserTeamService
{
    /// <summary>Null when the user has no team for this match.</summary>
    Task<UserTeamDto?> GetAsync(long userId, long matchId);
    Task<UserTeamDto> SaveAsync(long userId, long matchId, SaveUserTeamRequest request);
}

public class UserTeamService : IUserTeamService
{
    private readonly IMatchService _matches;
    private readonly IUserTeamRepository _teams;

    public UserTeamService(IMatchService matches, IUserTeamRepository teams)
    {
        _matches = matches;
        _teams = teams;
    }

    public async Task<UserTeamDto?> GetAsync(long userId, long matchId)
    {
        await _matches.GetMatchAsync(matchId);
        return await _teams.GetAsync(userId, matchId);
    }

    public async Task<UserTeamDto> SaveAsync(long userId, long matchId, SaveUserTeamRequest request)
    {
        var match = await _matches.GetMatchAsync(matchId);
        var closed = match.Status switch
        {
            MatchStatus.Live => "This match has started, so teams are locked.",
            MatchStatus.Completed => "This match is over, so teams are locked.",
            MatchStatus.Cancelled => "This match was cancelled.",
            _ => match.SquadsReady ? null : "Players are not announced yet."
        };
        if (closed is not null) throw new ConflictException(closed);

        var squad = await _matches.GetMatchPlayersAsync(matchId);
        var missing = request.PlayerIds.Except(squad.Select(p => p.PlayerId)).ToArray();
        if (missing.Length > 0)
        {
            var names = await _teams.GetPlayerNamesAsync(missing);
            throw new ConflictException(names.Count == 0
                ? "Your team has a player who isn't in this match."
                : $"Not in this match any more: {string.Join(", ", names)}. Choose someone else.");
        }

        var chosen = squad.Where(p => request.PlayerIds.Contains(p.PlayerId)).ToList();
        var problems = FantasyTeamRules.FindProblems(match, chosen, request);
        if (problems.Count > 0) throw new ValidationAppException(string.Join(" ", problems), problems);

        await _teams.SaveAsync(userId, matchId, request);
        return (await _teams.GetAsync(userId, matchId))!;
    }
}
