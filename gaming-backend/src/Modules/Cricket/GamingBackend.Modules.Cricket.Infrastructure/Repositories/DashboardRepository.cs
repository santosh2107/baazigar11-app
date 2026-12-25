using Dapper;
using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Shared.Infrastructure.Database;

namespace GamingBackend.Modules.Cricket.Infrastructure.Repositories;

/// <summary>Calls sp_get_dashboard in database/010_user_functions.sql.</summary>
public class DashboardRepository : IDashboardRepository
{
    private readonly IDbConnectionFactory _connectionFactory;

    public DashboardRepository(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<DashboardDto> GetAsync(DateTime dayStartUtc, DateTime dayEndUtc)
    {
        using var connection = _connectionFactory.CreateConnection();
        var dashboard = await connection.QuerySingleAsync<DashboardDto>(
            "SELECT * FROM sp_get_dashboard(@DayStart, @DayEnd)",
            new { DayStart = dayStartUtc, DayEnd = dayEndUtc });
        dashboard.LastSyncAtUtc = dashboard.LastSyncAtUtc?.ToUniversalTime();
        return dashboard;
    }
}
