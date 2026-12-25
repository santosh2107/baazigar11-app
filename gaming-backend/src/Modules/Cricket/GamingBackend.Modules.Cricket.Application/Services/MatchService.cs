using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Shared.Common.Exceptions;

namespace GamingBackend.Modules.Cricket.Application.Services;

/// <summary>
/// Checks what an admin typed. Rules that depend on saved data (status, picks, stats, duplicates)
/// are enforced inside the database functions, where they can't race with another request.
/// </summary>
public class MatchService : IMatchService
{
    public const decimal DefaultCredits = 8m;
    public const decimal MinCredits = 4m;
    public const decimal MaxCredits = 12m;
    public const int MaxPlayersPerTeam = 40;
    private const int MaxMatches = 200;

    private readonly IMatchRepository _repository;

    public MatchService(IMatchRepository repository)
    {
        _repository = repository;
    }

    public Task<List<GameMatchDto>> GetMatchesAsync(MatchStatus? status) =>
        _repository.GetMatchesAsync(status, MaxMatches);

    public async Task<GameMatchDto> GetMatchAsync(long matchId) =>
        await _repository.GetMatchAsync(matchId) ?? throw new NotFoundException("Match not found.");

    public async Task<List<MatchPlayerDto>> GetMatchPlayersAsync(long matchId)
    {
        await GetMatchAsync(matchId);
        return await _repository.GetMatchPlayersAsync(matchId);
    }

    public Task<List<AdminMatchDto>> GetAdminMatchesAsync() => _repository.GetAdminMatchesAsync(MaxMatches);

    public async Task<AdminMatchDto> GetAdminMatchAsync(long matchId) =>
        await _repository.GetAdminMatchAsync(matchId) ?? throw new NotFoundException("Match not found.");

    public async Task<List<AdminMatchPlayerDto>> GetAdminMatchPlayersAsync(long matchId)
    {
        await GetMatchAsync(matchId);
        return await _repository.GetAdminMatchPlayersAsync(matchId);
    }

    public Task<List<MatchTeamDto>> GetTeamsAsync() => _repository.GetTeamsAsync();

    public async Task<AdminMatchDto> CreateMatchAsync(CreateMatchRequest request)
    {
        CleanMatch(request);
        var matchId = await _repository.CreateMatchAsync(request);
        return await GetAdminMatchAsync(matchId);
    }

    public async Task<AdminMatchDto> UpdateMatchAsync(long matchId, UpdateMatchRequest request)
    {
        CleanMatch(request);
        request.ScoreSummary = string.IsNullOrWhiteSpace(request.ScoreSummary) ? null : request.ScoreSummary.Trim();
        await _repository.UpdateMatchAsync(matchId, request);
        return await GetAdminMatchAsync(matchId);
    }

    public async Task<List<AdminMatchPlayerDto>> SaveMatchPlayersAsync(long matchId, SaveMatchPlayersRequest request)
    {
        var match = await GetMatchAsync(matchId);
        var errors = new List<string>();
        var seen = new HashSet<(long, string)>();

        foreach (var player in request.Players)
        {
            player.Name = CleanText(player.Name);
            player.Credits ??= DefaultCredits;
            var label = player.Name.Length == 0 ? "A player without a name" : player.Name;

            if (player.Name.Length is 0 or > 100)
                errors.Add($"{label}: enter a name of up to 100 characters.");
            if (player.TeamId != match.TeamA.Id && player.TeamId != match.TeamB.Id)
                errors.Add($"{label}: choose one of this match's teams.");
            if (player.Role is null)
                errors.Add($"{label}: choose a role (WK, BAT, AR or BOWL).");
            if (player.Credits is < MinCredits or > MaxCredits || player.Credits * 2 % 1 != 0)
                errors.Add($"{label}: credits must be from {MinCredits:0} to {MaxCredits:0}, in steps of 0.5.");
            if (player.Name.Length > 0 && !seen.Add((player.TeamId, player.Name.ToLowerInvariant())))
                errors.Add($"{label}: listed twice in the same team.");
        }

        foreach (var team in new[] { match.TeamA, match.TeamB })
        {
            if (request.Players.Count(p => p.TeamId == team.Id) > MaxPlayersPerTeam)
                errors.Add($"{team.Name}: a squad can have up to {MaxPlayersPerTeam} players.");
        }

        if (errors.Count > 0)
            throw new ValidationAppException("Some players need fixing. Nothing was saved.", errors);

        await _repository.SaveMatchPlayersAsync(matchId, request.Players);
        return await _repository.GetAdminMatchPlayersAsync(matchId);
    }

    private static void CleanMatch(CreateMatchRequest request)
    {
        foreach (var team in new[] { request.TeamA, request.TeamB })
        {
            team.Name = CleanText(team.Name);
            team.ShortName = CleanText(team.ShortName).ToUpperInvariant();
        }
        request.Format = CleanText(request.Format);
        request.Venue = CleanText(request.Venue);

        if (string.Equals(request.TeamA.Name, request.TeamB.Name, StringComparison.OrdinalIgnoreCase))
            throw new ValidationAppException("Choose two different teams.");
        if (request.TeamA.ShortName == request.TeamB.ShortName)
            throw new ValidationAppException("The two teams need different short names.");
    }

    /// <summary>Trims and collapses spaces, so "Virat  Kohli " can't become a second player.</summary>
    private static string CleanText(string? value) =>
        string.Join(' ', (value ?? string.Empty).Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));
}
