using GamingBackend.Modules.Identity.Domain.Entities;

namespace GamingBackend.Modules.Identity.Application.Interfaces;

public interface IUserRepository
{
    Task<User?> GetByMobileNumberAsync(string mobileNumber);
    Task<User?> GetByEmailAsync(string email);
    Task<User?> GetByIdAsync(long id);
    Task<long> CreateAsync(User user);
    Task UpdateStatusAsync(long userId, UserStatus status);
    Task UpdatePasswordAsync(long userId, string passwordHash);
    Task<List<string>> GetRoleNamesAsync(long userId);
    Task AssignRoleAsync(long userId, string roleName);
    Task UpdateNameAsync(long userId, string fullName);
    /// <summary>Removes the personal data and logs the user out everywhere. Teams and answers stay.</summary>
    Task DeleteAsync(long userId);
}

public interface IRefreshTokenRepository
{
    Task<long> CreateAsync(RefreshToken refreshToken);
    Task<RefreshToken?> GetByTokenAsync(string token);
    Task RevokeAsync(string token);
    Task<int> PurgeExpiredAsync();
}
