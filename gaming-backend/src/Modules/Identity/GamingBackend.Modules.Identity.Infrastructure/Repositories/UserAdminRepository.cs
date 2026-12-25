using Dapper;
using GamingBackend.Modules.Identity.Application.Dtos;
using GamingBackend.Modules.Identity.Application.Interfaces;
using GamingBackend.Shared.Infrastructure.Database;

namespace GamingBackend.Modules.Identity.Infrastructure.Repositories;

/// <summary>Calls the functions in database/010_user_functions.sql.</summary>
public class UserAdminRepository : IUserAdminRepository
{
    private readonly IDbConnectionFactory _connectionFactory;

    public UserAdminRepository(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<(List<AdminUserDto> Users, int Total)> ListAsync(string? search, int offset, int limit)
    {
        var rows = await QueryAsync(search, null, offset, limit);
        return (rows.Select(ToDto).ToList(), rows.FirstOrDefault()?.Total ?? 0);
    }

    public async Task<AdminUserDto?> GetAsync(long userId)
    {
        var rows = await QueryAsync(null, userId, 0, 1);
        return rows.Select(ToDto).FirstOrDefault();
    }

    public Task SetBlockedAsync(long adminId, long userId, bool blocked) =>
        _connectionFactory.WithRulesAsync(connection => connection.ExecuteAsync(
            "SELECT sp_set_user_blocked(@AdminId, @UserId, @Blocked)",
            new { AdminId = adminId, UserId = userId, Blocked = blocked }));

    private async Task<List<Row>> QueryAsync(string? search, long? userId, int offset, int limit)
    {
        using var connection = _connectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<Row>(
            "SELECT * FROM sp_list_users(@Search, @UserId, @Offset, @Limit)",
            new { Search = search, UserId = userId, Offset = offset, Limit = limit });
        return rows.ToList();
    }

    private static AdminUserDto ToDto(Row row) => new()
    {
        Id = row.Id,
        FullName = row.FullName,
        MobileNumber = row.MobileNumber,
        Email = row.Email,
        Status = (AccountStatus)row.Status,
        Roles = row.Roles.ToList(),
        CreatedAtUtc = row.CreatedAt.ToUniversalTime(),
        Teams = row.Teams,
        Answers = row.Answers
    };

    private sealed class Row
    {
        public long Id { get; set; }
        public string? FullName { get; set; }
        public string? MobileNumber { get; set; }
        public string? Email { get; set; }
        public short Status { get; set; }
        public string[] Roles { get; set; } = Array.Empty<string>();
        public DateTime CreatedAt { get; set; }
        public int Teams { get; set; }
        public int Answers { get; set; }
        public int Total { get; set; }
    }
}
