using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Services;

public interface IUserTeamService
{
    /// <summary>Null when the user has no team for this match.</summary>
    Task<UserTeamDto?> GetAsync(long userId, long matchId);
    Task<UserTeamDto> SaveAsync(long userId, long matchId, SaveUserTeamRequest request);
}
