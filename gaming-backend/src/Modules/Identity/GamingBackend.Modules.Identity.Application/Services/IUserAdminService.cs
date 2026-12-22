using GamingBackend.Modules.Identity.Application.Dtos;

namespace GamingBackend.Modules.Identity.Application.Services;

public interface IUserAdminService
{
    Task<AdminUserPageDto> ListAsync(string? search, int page);
    Task<AdminUserDto> SetBlockedAsync(long adminId, long userId, bool blocked);
}
