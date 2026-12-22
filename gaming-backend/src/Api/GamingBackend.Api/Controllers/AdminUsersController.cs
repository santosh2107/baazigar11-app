using GamingBackend.Api.Extensions;
using GamingBackend.Modules.Identity.Application.Dtos;
using GamingBackend.Modules.Identity.Application.Services;
using GamingBackend.Shared.Common;
using GamingBackend.Shared.Common.Constants;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GamingBackend.Api.Controllers;

/// <summary>SuperAdmin and Support Executive can look up users. Only SuperAdmin can block and unblock.</summary>
[ApiController]
[Route("api/admin/users")]
[Authorize(Roles = Viewers)]
public class AdminUsersController : ControllerBase
{
    private const string Viewers = $"{RoleNames.SuperAdmin},{RoleNames.SupportExecutive}";

    private readonly IUserAdminService _users;

    public AdminUsersController(IUserAdminService users)
    {
        _users = users;
    }

    /// <summary>50 users per page, newest first. The search looks in the name, mobile number and email, or matches the id.</summary>
    [HttpGet]
    public async Task<ActionResult<ApiResponse<AdminUserPageDto>>> List([FromQuery] string? search, [FromQuery] int page = 1)
    {
        return Ok(ApiResponse<AdminUserPageDto>.Ok(await _users.ListAsync(search, page)));
    }

    /// <summary>A blocked user is logged out everywhere and refused at their next request.</summary>
    [HttpPut("{userId:long}/status")]
    [Authorize(Roles = RoleNames.SuperAdmin)]
    public async Task<ActionResult<ApiResponse<AdminUserDto>>> SetStatus(long userId, [FromBody] SetUserBlockedRequest request)
    {
        var user = await _users.SetBlockedAsync(User.GetUserId(), userId, request.Blocked!.Value);
        return Ok(ApiResponse<AdminUserDto>.Ok(user, request.Blocked.Value ? "User blocked." : "User unblocked."));
    }
}
