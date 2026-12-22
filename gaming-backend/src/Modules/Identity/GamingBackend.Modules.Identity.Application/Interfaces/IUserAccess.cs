namespace GamingBackend.Modules.Identity.Application.Interfaces;

/// <summary>Checked on every request with a login, so a blocked or deleted user is refused at once.</summary>
public interface IUserAccess
{
    Task<bool> IsAllowedAsync(long userId);
    /// <summary>Call after a user's status changes, so the next request reads it again.</summary>
    void Forget(long userId);
}
