using GamingBackend.Modules.Identity.Application.Dtos;
using GamingBackend.Modules.Identity.Application.Interfaces;
using GamingBackend.Shared.Common.Exceptions;

namespace GamingBackend.Modules.Identity.Application.Services;

public class UserAdminService : IUserAdminService
{
    public const int PageSize = 50;
    private const int MaxSearchLength = 100;

    private readonly IUserAdminRepository _users;
    private readonly IUserAccess _access;

    public UserAdminService(IUserAdminRepository users, IUserAccess access)
    {
        _users = users;
        _access = access;
    }

    public async Task<AdminUserPageDto> ListAsync(string? search, int page)
    {
        search = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        if (search?.Length > MaxSearchLength)
        {
            throw new ValidationAppException($"The search can have up to {MaxSearchLength} characters.");
        }

        page = Math.Max(page, 1);
        var (users, total) = await _users.ListAsync(search, (page - 1) * PageSize, PageSize);
        return new AdminUserPageDto { Users = users, Total = total, Page = page, PageSize = PageSize };
    }

    public async Task<AdminUserDto> SetBlockedAsync(long adminId, long userId, bool blocked)
    {
        await _users.SetBlockedAsync(adminId, userId, blocked);
        _access.Forget(userId);
        return await _users.GetAsync(userId) ?? throw new NotFoundException("User not found.");
    }
}
