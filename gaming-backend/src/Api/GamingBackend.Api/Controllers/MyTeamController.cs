using System.Security.Claims;
using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Services;
using GamingBackend.Shared.Common;
using GamingBackend.Shared.Common.Constants;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GamingBackend.Api.Controllers;

/// <summary>The logged-in player's own fantasy team. The user always comes from the login, never from the request.</summary>
[ApiController]
[Route("api/matches/{matchId:long}/my-team")]
[Authorize(Roles = RoleNames.Player)]
public class MyTeamController : ControllerBase
{
    private readonly IUserTeamService _userTeamService;

    public MyTeamController(IUserTeamService userTeamService)
    {
        _userTeamService = userTeamService;
    }

    private long UserId => long.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub")!);

    /// <summary>Data is null when the player has no team for this match.</summary>
    [HttpGet]
    public async Task<ActionResult<ApiResponse<UserTeamDto?>>> Get(long matchId)
    {
        return Ok(ApiResponse<UserTeamDto?>.Ok(await _userTeamService.GetAsync(UserId, matchId)));
    }

    /// <summary>Creates the team, or replaces the one already saved.</summary>
    [HttpPut]
    public async Task<ActionResult<ApiResponse<UserTeamDto>>> Save(long matchId, [FromBody] SaveUserTeamRequest request)
    {
        return Ok(ApiResponse<UserTeamDto>.Ok(await _userTeamService.SaveAsync(UserId, matchId, request)));
    }
}
