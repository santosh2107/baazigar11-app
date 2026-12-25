using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Services;

public interface IMyGamesService
{
    /// <summary>The matches the player has a team or an answer in: live, then upcoming, then the newest past ones.</summary>
    Task<List<MyGameDto>> GetAsync(long userId);
    Task<MyPointsDto> GetPointsAsync(long userId);
}
