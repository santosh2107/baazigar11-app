using System.Text.RegularExpressions;
using GamingBackend.Modules.Identity.Application.Dtos;
using GamingBackend.Modules.Identity.Application.Interfaces;
using GamingBackend.Shared.Common.Constants;
using GamingBackend.Shared.Common.Exceptions;

namespace GamingBackend.Modules.Identity.Application.Services;

public partial class ProfileService : IProfileService
{
    public const int MinNameLength = 2;
    public const int MaxNameLength = 50;

    private readonly IUserRepository _users;
    private readonly IAuthService _auth;
    private readonly IUserAccess _access;

    public ProfileService(IUserRepository users, IAuthService auth, IUserAccess access)
    {
        _users = users;
        _auth = auth;
        _access = access;
    }

    public async Task<UserProfileDto> UpdateNameAsync(long userId, string fullName)
    {
        await _users.UpdateNameAsync(userId, CleanName(fullName));
        return await _auth.GetProfileAsync(userId);
    }

    public async Task DeleteAccountAsync(long userId)
    {
        var roles = await _users.GetRoleNamesAsync(userId);
        if (roles.Any(role => RoleNames.AdminRoles.Contains(role)))
        {
            throw new ForbiddenAppException("Staff accounts can't be deleted in the app.");
        }

        await _users.DeleteAsync(userId);
        _access.Forget(userId);
    }

    /// <summary>Spaces at the ends are removed, and spaces inside are kept single.</summary>
    public static string CleanName(string? fullName)
    {
        var name = Spaces().Replace(fullName ?? string.Empty, " ").Trim();
        if (name.Length < MinNameLength || name.Length > MaxNameLength)
        {
            throw new ValidationAppException($"Your name must have {MinNameLength} to {MaxNameLength} characters.");
        }

        if (name.Any(char.IsControl))
        {
            throw new ValidationAppException("Your name has a character that can't be used.");
        }

        return name;
    }

    [GeneratedRegex(@"\s+")]
    private static partial Regex Spaces();
}
