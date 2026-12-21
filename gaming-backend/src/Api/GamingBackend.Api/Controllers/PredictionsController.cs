using GamingBackend.Api.Extensions;
using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Services;
using GamingBackend.Shared.Common;
using GamingBackend.Shared.Common.Constants;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GamingBackend.Api.Controllers;

/// <summary>The logged-in player's own predictions. The user always comes from the login, never from the request.</summary>
[ApiController]
[Route("api")]
[Authorize(Roles = RoleNames.Player)]
public class PredictionsController : ControllerBase
{
    private readonly IPredictionService _predictionService;

    public PredictionsController(IPredictionService predictionService)
    {
        _predictionService = predictionService;
    }

    [HttpGet("matches/{matchId:long}/predictions")]
    public async Task<ActionResult<ApiResponse<PredictionsDto>>> Get(long matchId)
    {
        return Ok(ApiResponse<PredictionsDto>.Ok(await _predictionService.GetAsync(User.GetUserId(), matchId)));
    }

    /// <summary>Saves one or both answers. If one is refused, for example because it is too late, nothing is saved.</summary>
    [HttpPut("matches/{matchId:long}/predictions")]
    public async Task<ActionResult<ApiResponse<PredictionsDto>>> Save(long matchId, [FromBody] SavePredictionsRequest request)
    {
        return Ok(ApiResponse<PredictionsDto>.Ok(await _predictionService.SaveAsync(User.GetUserId(), matchId, request)));
    }

    /// <summary>The top 100 over all matches, plus the player's own rank.</summary>
    [HttpGet("predictions/leaderboard")]
    public async Task<ActionResult<ApiResponse<PredictionLeaderboardDto>>> GetLeaderboard()
    {
        return Ok(ApiResponse<PredictionLeaderboardDto>.Ok(await _predictionService.GetLeaderboardAsync(User.GetUserId())));
    }
}
