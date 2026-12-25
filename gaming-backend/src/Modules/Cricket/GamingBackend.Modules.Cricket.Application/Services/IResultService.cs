using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Services;

public interface IResultService
{
    Task<List<AdminMatchPlayerDto>> SaveAsync(long matchId, SaveResultRequest request);
    Task<AdminMatchDto> FinalizeAsync(long matchId);
    Task<LeaderboardDto> GetLeaderboardAsync(long matchId, long userId);
}
