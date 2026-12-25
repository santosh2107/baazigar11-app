using GamingBackend.Modules.Identity.Application.Dtos;

namespace GamingBackend.Modules.Identity.Application.Services;

/// <summary>Changes a user makes to their own account.</summary>
public interface IProfileService
{
    Task<UserProfileDto> UpdateNameAsync(long userId, string fullName);
    Task DeleteAccountAsync(long userId);
}
