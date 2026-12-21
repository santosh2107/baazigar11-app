using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Interfaces;

public interface IMatchRepository
{
    Task<List<AdminMatchDto>> GetMatchesAsync(MatchStatus? status, int limit);
    Task<AdminMatchDto?> GetMatchAsync(long matchId);
    Task<List<AdminMatchPlayerDto>> GetMatchPlayersAsync(long matchId);
    Task<List<MatchTeamDto>> GetTeamsAsync();
    Task<long> CreateMatchAsync(CreateMatchRequest request);
    Task UpdateMatchAsync(long matchId, UpdateMatchRequest request);
    Task SaveMatchPlayersAsync(long matchId, IReadOnlyList<SquadPlayerInput> players);
}
