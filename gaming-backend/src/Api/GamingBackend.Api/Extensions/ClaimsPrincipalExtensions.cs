using System.Security.Claims;

namespace GamingBackend.Api.Extensions;

public static class ClaimsPrincipalExtensions
{
    /// <summary>The logged-in user's id, taken from their token.</summary>
    public static long GetUserId(this ClaimsPrincipal user) =>
        user.TryGetUserId() ?? throw new InvalidOperationException("The login has no user id.");

    /// <summary>Null if the token has no readable user id.</summary>
    public static long? TryGetUserId(this ClaimsPrincipal user) =>
        long.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier) ?? user.FindFirstValue("sub"), out var id) ? id : null;
}
