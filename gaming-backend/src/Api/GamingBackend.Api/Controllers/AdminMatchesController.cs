using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Services;
using GamingBackend.Shared.Common;
using GamingBackend.Shared.Common.Constants;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GamingBackend.Api.Controllers;

/// <summary>Match management. All staff can look; only Super Admin and Game Manager can change.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = Staff)]
public class AdminMatchesController : ControllerBase
{
    private const string Editors = $"{RoleNames.SuperAdmin},{RoleNames.GameManager}";
    private const string Staff = $"{Editors},{RoleNames.SupportExecutive}";

    private readonly IMatchService _matchService;
    private readonly IResultService _resultService;

    public AdminMatchesController(IMatchService matchService, IResultService resultService)
    {
        _matchService = matchService;
        _resultService = resultService;
    }

    [HttpGet("matches")]
    public async Task<ActionResult<ApiResponse<List<AdminMatchDto>>>> GetMatches()
    {
        return Ok(ApiResponse<List<AdminMatchDto>>.Ok(await _matchService.GetAdminMatchesAsync()));
    }

    [HttpGet("matches/{matchId:long}")]
    public async Task<ActionResult<ApiResponse<AdminMatchDto>>> GetMatch(long matchId)
    {
        return Ok(ApiResponse<AdminMatchDto>.Ok(await _matchService.GetAdminMatchAsync(matchId)));
    }

    [HttpGet("matches/{matchId:long}/players")]
    public async Task<ActionResult<ApiResponse<List<AdminMatchPlayerDto>>>> GetMatchPlayers(long matchId)
    {
        return Ok(ApiResponse<List<AdminMatchPlayerDto>>.Ok(await _matchService.GetAdminMatchPlayersAsync(matchId)));
    }

    [HttpGet("teams")]
    public async Task<ActionResult<ApiResponse<List<MatchTeamDto>>>> GetTeams()
    {
        return Ok(ApiResponse<List<MatchTeamDto>>.Ok(await _matchService.GetTeamsAsync()));
    }

    [HttpPost("matches")]
    [Authorize(Roles = Editors)]
    public async Task<ActionResult<ApiResponse<AdminMatchDto>>> CreateMatch([FromBody] CreateMatchRequest request)
    {
        return Ok(ApiResponse<AdminMatchDto>.Ok(await _matchService.CreateMatchAsync(request)));
    }

    [HttpPut("matches/{matchId:long}")]
    [Authorize(Roles = Editors)]
    public async Task<ActionResult<ApiResponse<AdminMatchDto>>> UpdateMatch(long matchId, [FromBody] UpdateMatchRequest request)
    {
        return Ok(ApiResponse<AdminMatchDto>.Ok(await _matchService.UpdateMatchAsync(matchId, request)));
    }

    /// <summary>Replaces both squads. Players left out are removed.</summary>
    [HttpPut("matches/{matchId:long}/players")]
    [Authorize(Roles = Editors)]
    public async Task<ActionResult<ApiResponse<List<AdminMatchPlayerDto>>>> SaveMatchPlayers(
        long matchId, [FromBody] SaveMatchPlayersRequest request)
    {
        return Ok(ApiResponse<List<AdminMatchPlayerDto>>.Ok(await _matchService.SaveMatchPlayersAsync(matchId, request)));
    }

    /// <summary>Saves player stats, toss and winner. Points and ranks update at once, marked "not final".</summary>
    [HttpPut("matches/{matchId:long}/result")]
    [Authorize(Roles = Editors)]
    public async Task<ActionResult<ApiResponse<List<AdminMatchPlayerDto>>>> SaveResult(long matchId, [FromBody] SaveResultRequest request)
    {
        return Ok(ApiResponse<List<AdminMatchPlayerDto>>.Ok(await _resultService.SaveAsync(matchId, request)));
    }

    [HttpPost("matches/{matchId:long}/finalize")]
    [Authorize(Roles = Editors)]
    public async Task<ActionResult<ApiResponse<AdminMatchDto>>> FinalizeMatch(long matchId)
    {
        return Ok(ApiResponse<AdminMatchDto>.Ok(await _resultService.FinalizeAsync(matchId)));
    }
}
