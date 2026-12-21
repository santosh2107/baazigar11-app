using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Services;

public interface IPredictionService
{
    Task<PredictionsDto> GetAsync(long userId, long matchId);
    Task<PredictionsDto> SaveAsync(long userId, long matchId, SavePredictionsRequest request);
    Task<PredictionLeaderboardDto> GetLeaderboardAsync(long userId);
}
