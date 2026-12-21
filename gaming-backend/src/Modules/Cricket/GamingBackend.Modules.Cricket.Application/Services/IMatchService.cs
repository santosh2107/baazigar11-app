using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Services;

public interface IMatchService
{
    Task<List<AdminMatchDto>> GetMatchesAsync(MatchStatus? status);
    Task<AdminMatchDto> GetMatchAsync(long matchId);
    Task<List<AdminMatchPlayerDto>> GetMatchPlayersAsync(long matchId);
    Task<List<MatchTeamDto>> GetTeamsAsync();
    Task<AdminMatchDto> CreateMatchAsync(CreateMatchRequest request);
    Task<AdminMatchDto> UpdateMatchAsync(long matchId, UpdateMatchRequest request);
    Task<List<AdminMatchPlayerDto>> SaveMatchPlayersAsync(long matchId, SaveMatchPlayersRequest request);
}
