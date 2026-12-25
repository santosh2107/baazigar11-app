using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Interfaces;

public interface IMyGamesRepository
{
    /// <summary>In the order to show them. Only the id of each match is filled in.</summary>
    Task<List<MyGameDto>> GetAsync(long userId, int limit);
    Task<MyPointsDto> GetPointsAsync(long userId);
}
