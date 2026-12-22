using GamingBackend.Api.Extensions;
using GamingBackend.Modules.Identity.Application.Dtos;
using GamingBackend.Modules.Identity.Application.Services;
using GamingBackend.Shared.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GamingBackend.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly IProfileService _profileService;

    public UsersController(IAuthService authService, IProfileService profileService)
    {
        _authService = authService;
        _profileService = profileService;
    }

    [HttpGet("me")]
    public async Task<ActionResult<ApiResponse<UserProfileDto>>> GetMe()
    {
        var profile = await _authService.GetProfileAsync(User.GetUserId());
        return Ok(ApiResponse<UserProfileDto>.Ok(profile));
    }

    /// <summary>The name other users see, 2 to 50 characters.</summary>
    [HttpPut("me")]
    public async Task<ActionResult<ApiResponse<UserProfileDto>>> UpdateMe([FromBody] UpdateProfileRequest request)
    {
        var profile = await _profileService.UpdateNameAsync(User.GetUserId(), request.FullName);
        return Ok(ApiResponse<UserProfileDto>.Ok(profile, "Name saved."));
    }

    /// <summary>
    /// Removes the name, mobile number and email, and logs out everywhere. Teams and answers stay as "Deleted player",
    /// so other users' ranks don't change. Staff accounts are refused.
    /// </summary>
    [HttpDelete("me")]
    public async Task<ActionResult<ApiResponse>> DeleteMe()
    {
        await _profileService.DeleteAccountAsync(User.GetUserId());
        return Ok(ApiResponse.Ok("Account deleted."));
    }
}
