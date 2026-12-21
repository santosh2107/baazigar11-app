using System.Security.Claims;
using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Services;
using GamingBackend.Shared.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GamingBackend.Api.Controllers;

[ApiController]
[Route("api/matches/{matchId:long}/leaderboard")]
[Authorize]
public class LeaderboardController : ControllerBase
{
    private readonly IResultService _resultService;

    public LeaderboardController(IResultService resultService)
    {
        _resultService = resultService;
    }

    /// <summary>The top 100, plus the user's own rank. Before the match starts, only how many have joined.</summary>
    [HttpGet]
    public async Task<ActionResult<ApiResponse<LeaderboardDto>>> Get(long matchId)
    {
        var userId = long.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub")!);
        return Ok(ApiResponse<LeaderboardDto>.Ok(await _resultService.GetLeaderboardAsync(matchId, userId)));
    }
}
