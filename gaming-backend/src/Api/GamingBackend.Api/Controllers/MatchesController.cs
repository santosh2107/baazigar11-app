using GamingBackend.Modules.Cricket.Application;
using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Shared.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GamingBackend.Api.Controllers;

/// <summary>Backed by MockCricketDataProvider for Sprint 1 — see that class for details.</summary>
[ApiController]
[Route("api/matches")]
[Authorize]
public class MatchesController : ControllerBase
{
    private readonly ICricketDataProvider _cricketDataProvider;

    public MatchesController(ICricketDataProvider cricketDataProvider)
    {
        _cricketDataProvider = cricketDataProvider;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<MatchDto>>>> GetMatches([FromQuery] MatchStatus? status)
    {
        var matches = await _cricketDataProvider.GetMatchesAsync(status);
        return Ok(ApiResponse<List<MatchDto>>.Ok(matches));
    }

    [HttpGet("{matchId}")]
    public async Task<ActionResult<ApiResponse<MatchDto>>> GetMatch(string matchId)
    {
        var match = await _cricketDataProvider.GetMatchByIdAsync(matchId);
        if (match is null) return NotFound(ApiResponse.Fail("Match not found."));
        return Ok(ApiResponse<MatchDto>.Ok(match));
    }
}
