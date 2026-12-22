using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Services;

public interface IDashboardService
{
    /// <summary>"Today" is the admin's own day: the browser sends when it starts and ends.</summary>
    Task<DashboardDto> GetAsync(DateTime dayStartUtc, DateTime dayEndUtc);
}
