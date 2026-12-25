using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Shared.Common.Exceptions;

namespace GamingBackend.Modules.Cricket.Application.Services;

public class DashboardService : IDashboardService
{
    /// <summary>A day is 23 to 25 hours long where clocks change. More than this is a mistake.</summary>
    private static readonly TimeSpan MaxDay = TimeSpan.FromHours(26);

    private readonly IDashboardRepository _dashboard;

    public DashboardService(IDashboardRepository dashboard)
    {
        _dashboard = dashboard;
    }

    public Task<DashboardDto> GetAsync(DateTime dayStartUtc, DateTime dayEndUtc)
    {
        var length = dayEndUtc - dayStartUtc;
        if (length <= TimeSpan.Zero || length > MaxDay)
        {
            throw new ValidationAppException("The day must end after it starts, and be at most 26 hours long.");
        }

        return _dashboard.GetAsync(dayStartUtc, dayEndUtc);
    }
}
