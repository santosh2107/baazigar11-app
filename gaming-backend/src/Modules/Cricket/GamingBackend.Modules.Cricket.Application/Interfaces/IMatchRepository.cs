using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Interfaces;

public interface IMatchRepository
{
    Task<List<GameMatchDto>> GetMatchesAsync(MatchStatus? status, int limit);
    /// <summary>In no particular order.</summary>
    Task<List<GameMatchDto>> GetMatchesAsync(IReadOnlyCollection<long> matchIds);
    Task<GameMatchDto?> GetMatchAsync(long matchId);
    Task<List<MatchPlayerDto>> GetMatchPlayersAsync(long matchId);

    // The same for the admin site, with counts that are slow in a big match.
    Task<List<AdminMatchDto>> GetAdminMatchesAsync(int limit);
    Task<AdminMatchDto?> GetAdminMatchAsync(long matchId);
    Task<List<AdminMatchPlayerDto>> GetAdminMatchPlayersAsync(long matchId);

    Task<List<MatchTeamDto>> GetTeamsAsync();
    Task<long> CreateMatchAsync(CreateMatchRequest request);
    Task UpdateMatchAsync(long matchId, UpdateMatchRequest request);
    Task SaveMatchPlayersAsync(long matchId, IReadOnlyList<SquadPlayerInput> players);
}
