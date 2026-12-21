using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Services;

public interface IMatchService
{
    Task<List<GameMatchDto>> GetMatchesAsync(MatchStatus? status);
    Task<GameMatchDto> GetMatchAsync(long matchId);
    Task<List<MatchPlayerDto>> GetMatchPlayersAsync(long matchId);

    // The same for the admin site, with counts that are slow in a big match.
    Task<List<AdminMatchDto>> GetAdminMatchesAsync();
    Task<AdminMatchDto> GetAdminMatchAsync(long matchId);
    Task<List<AdminMatchPlayerDto>> GetAdminMatchPlayersAsync(long matchId);

    Task<List<MatchTeamDto>> GetTeamsAsync();
    Task<AdminMatchDto> CreateMatchAsync(CreateMatchRequest request);
    Task<AdminMatchDto> UpdateMatchAsync(long matchId, UpdateMatchRequest request);
    Task<List<AdminMatchPlayerDto>> SaveMatchPlayersAsync(long matchId, SaveMatchPlayersRequest request);
}
