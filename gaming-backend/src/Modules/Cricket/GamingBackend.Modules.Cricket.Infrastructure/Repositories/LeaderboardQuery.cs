using Dapper;
using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Shared.Infrastructure.Database;

namespace GamingBackend.Modules.Cricket.Infrastructure.Repositories;

internal static class LeaderboardQuery
{
    /// <summary>Runs a leaderboard function. Every row it returns also carries how many are ranked in total.</summary>
    public static async Task<(int Joined, List<LeaderboardRowDto> Rows)> QueryLeaderboardAsync(
        this IDbConnectionFactory factory, string sql, object parameters)
    {
        using var connection = factory.CreateConnection();
        var rows = (await connection.QueryAsync<Row>(sql, parameters)).ToList();
        return (rows.FirstOrDefault()?.Joined ?? 0, rows.ToList<LeaderboardRowDto>());
    }

    private sealed class Row : LeaderboardRowDto
    {
        public int Joined { get; set; }
    }
}
