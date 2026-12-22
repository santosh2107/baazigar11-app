using GamingBackend.Modules.Identity.Application.Dtos;

namespace GamingBackend.Modules.Identity.Application.Interfaces;

public interface IUserAdminRepository
{
    /// <summary>Newest first. Total counts every match of the search, not only this page.</summary>
    Task<(List<AdminUserDto> Users, int Total)> ListAsync(string? search, int offset, int limit);
    Task<AdminUserDto?> GetAsync(long userId);
    /// <summary>Checks the rules in the database: not yourself, not the last active SuperAdmin, not a deleted account.</summary>
    Task SetBlockedAsync(long adminId, long userId, bool blocked);
}
