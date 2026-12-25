using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Interfaces;

public interface IUserTeamRepository
{
    Task<UserTeamDto?> GetAsync(long userId, long matchId);
    Task SaveAsync(long userId, long matchId, SaveUserTeamRequest team);
    Task<List<string>> GetPlayerNamesAsync(long[] playerIds);
}
