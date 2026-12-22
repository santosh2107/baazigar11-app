using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Interfaces;

public interface IDashboardRepository
{
    Task<DashboardDto> GetAsync(DateTime dayStartUtc, DateTime dayEndUtc);
}
