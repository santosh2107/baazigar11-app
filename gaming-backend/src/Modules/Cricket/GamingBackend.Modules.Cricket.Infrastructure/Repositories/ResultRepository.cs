using System.Text.Json;
using Dapper;
using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Shared.Infrastructure.Database;

namespace GamingBackend.Modules.Cricket.Infrastructure.Repositories;

/// <summary>Calls the PostgreSQL functions in database/008_points_functions.sql.</summary>
public class ResultRepository : IResultRepository
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly IDbConnectionFactory _connectionFactory;

    public ResultRepository(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public Task SaveAsync(long matchId, SaveResultRequest request) =>
        _connectionFactory.WithRulesAsync(connection => connection.ExecuteAsync(
            "SELECT sp_save_match_result(@MatchId, CAST(@Stats AS jsonb), @TossWinnerId, @NoToss, @WinnerId, @NoWinner)",
            new
            {
                MatchId = matchId,
                Stats = JsonSerializer.Serialize(request.Players, JsonOptions),
                request.TossWinnerId,
                request.NoToss,
                request.WinnerId,
                request.NoWinner
            }));

    public Task FinalizeAsync(long matchId) =>
        _connectionFactory.WithRulesAsync(connection => connection.ExecuteAsync(
            "SELECT sp_finalize_match(@MatchId)",
            new { MatchId = matchId }));

    public async Task<(int Joined, List<LeaderboardRowDto> Rows)> GetLeaderboardAsync(long matchId, long userId, int limit)
    {
        using var connection = _connectionFactory.CreateConnection();
        var rows = (await connection.QueryAsync<Row>(
            "SELECT * FROM sp_get_leaderboard(@MatchId, @UserId, @Limit)",
            new { MatchId = matchId, UserId = userId, Limit = limit })).ToList();
        return (rows.FirstOrDefault()?.Joined ?? 0, rows.ToList<LeaderboardRowDto>());
    }

    /// <summary>Every row also carries how many teams there are in total.</summary>
    private sealed class Row : LeaderboardRowDto
    {
        public int Joined { get; set; }
    }
}
