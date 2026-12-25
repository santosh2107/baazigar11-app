using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Interfaces;

public interface IResultRepository
{
    Task SaveAsync(long matchId, SaveResultRequest request);
    Task FinalizeAsync(long matchId);
    Task<(int Joined, List<LeaderboardRowDto> Rows)> GetLeaderboardAsync(long matchId, long userId, int limit);
}
