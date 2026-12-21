using System.Security.Claims;

namespace GamingBackend.Api.Extensions;

public static class ClaimsPrincipalExtensions
{
    /// <summary>The logged-in user's id, taken from their token.</summary>
    public static long GetUserId(this ClaimsPrincipal user) =>
        long.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier) ?? user.FindFirstValue("sub")!);
}
