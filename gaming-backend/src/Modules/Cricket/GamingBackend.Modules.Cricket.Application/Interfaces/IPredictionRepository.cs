using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Interfaces;

public interface IPredictionRepository
{
    Task<(QuestionDto Winner, QuestionDto Toss)> GetAsync(long userId, long matchId);
    Task SaveAsync(long userId, long matchId, SavePredictionsRequest request);
    Task<(int Joined, List<LeaderboardRowDto> Rows)> GetLeaderboardAsync(long userId, int limit);
}
