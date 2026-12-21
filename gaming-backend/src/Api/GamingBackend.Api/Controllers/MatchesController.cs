using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Services;
using GamingBackend.Shared.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GamingBackend.Api.Controllers;

/// <summary>Matches as players see them. Returned as the base types, so admin-only counts stay out.</summary>
[ApiController]
[Route("api/matches")]
[Authorize]
public class MatchesController : ControllerBase
{
    private readonly IMatchService _matchService;

    public MatchesController(IMatchService matchService)
    {
        _matchService = matchService;
    }

    /// <summary>Completed also includes cancelled matches.</summary>
    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<GameMatchDto>>>> GetMatches([FromQuery] MatchStatus? status)
    {
        var matches = await _matchService.GetMatchesAsync(status);
        return Ok(ApiResponse<List<GameMatchDto>>.Ok(matches.ToList<GameMatchDto>()));
    }

    [HttpGet("{matchId:long}")]
    public async Task<ActionResult<ApiResponse<GameMatchDto>>> GetMatch(long matchId)
    {
        return Ok(ApiResponse<GameMatchDto>.Ok(await _matchService.GetMatchAsync(matchId)));
    }

    [HttpGet("{matchId:long}/players")]
    public async Task<ActionResult<ApiResponse<List<MatchPlayerDto>>>> GetMatchPlayers(long matchId)
    {
        var players = await _matchService.GetMatchPlayersAsync(matchId);
        return Ok(ApiResponse<List<MatchPlayerDto>>.Ok(players.ToList<MatchPlayerDto>()));
    }
}
