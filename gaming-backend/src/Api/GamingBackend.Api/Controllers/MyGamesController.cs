using GamingBackend.Api.Extensions;
using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Services;
using GamingBackend.Shared.Common;
using GamingBackend.Shared.Common.Constants;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GamingBackend.Api.Controllers;

/// <summary>The logged-in player's own matches. The user always comes from the login, never from the request.</summary>
[ApiController]
[Route("api/my-games")]
[Authorize(Roles = RoleNames.Player)]
public class MyGamesController : ControllerBase
{
    private readonly IMyGamesService _myGamesService;

    public MyGamesController(IMyGamesService myGamesService)
    {
        _myGamesService = myGamesService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<MyGameDto>>>> Get()
    {
        return Ok(ApiResponse<List<MyGameDto>>.Ok(await _myGamesService.GetAsync(User.GetUserId())));
    }

    /// <summary>The player's total: fantasy points of finalized matches, plus prediction points.</summary>
    [HttpGet("~/api/my-points")]
    public async Task<ActionResult<ApiResponse<MyPointsDto>>> GetPoints()
    {
        return Ok(ApiResponse<MyPointsDto>.Ok(await _myGamesService.GetPointsAsync(User.GetUserId())));
    }
}
