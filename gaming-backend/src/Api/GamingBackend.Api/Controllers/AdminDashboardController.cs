using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Services;
using GamingBackend.Shared.Common;
using GamingBackend.Shared.Common.Constants;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GamingBackend.Api.Controllers;

[ApiController]
[Route("api/admin/dashboard")]
[Authorize(Roles = Staff)]
public class AdminDashboardController : ControllerBase
{
    private const string Staff = $"{RoleNames.SuperAdmin},{RoleNames.GameManager},{RoleNames.SupportExecutive}";

    private readonly IDashboardService _dashboard;

    public AdminDashboardController(IDashboardService dashboard)
    {
        _dashboard = dashboard;
    }

    /// <summary>"Today" is the admin's own day, for example dayStart=2026-12-21T18:30:00Z and dayEnd=2026-12-22T18:30:00Z.</summary>
    [HttpGet]
    public async Task<ActionResult<ApiResponse<DashboardDto>>> Get([FromQuery] DateTimeOffset dayStart, [FromQuery] DateTimeOffset dayEnd)
    {
        return Ok(ApiResponse<DashboardDto>.Ok(await _dashboard.GetAsync(dayStart.UtcDateTime, dayEnd.UtcDateTime)));
    }
}
