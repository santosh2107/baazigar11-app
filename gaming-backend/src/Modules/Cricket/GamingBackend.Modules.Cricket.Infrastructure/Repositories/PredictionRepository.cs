using Dapper;
using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Shared.Infrastructure.Database;

namespace GamingBackend.Modules.Cricket.Infrastructure.Repositories;

/// <summary>Calls the PostgreSQL functions in database/009_prediction_functions.sql.</summary>
public class PredictionRepository : IPredictionRepository
{
    private readonly IDbConnectionFactory _connectionFactory;

    public PredictionRepository(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<(QuestionDto Winner, QuestionDto Toss)> GetAsync(long userId, long matchId)
    {
        using var connection = _connectionFactory.CreateConnection();
        var rows = (await connection.QueryAsync<Row>(
            "SELECT * FROM sp_get_predictions(@UserId, @MatchId)",
            new { UserId = userId, MatchId = matchId })).ToDictionary(row => row.Question);
        return (ToDto(rows["winner"]), ToDto(rows["toss"]));
    }

    public Task SaveAsync(long userId, long matchId, SavePredictionsRequest request) =>
        _connectionFactory.WithRulesAsync(connection => connection.ExecuteAsync(
            "SELECT sp_save_predictions(@UserId, @MatchId, @WinnerTeamId, @TossTeamId)",
            new { UserId = userId, MatchId = matchId, request.WinnerTeamId, request.TossTeamId }));

    public Task<(int Joined, List<LeaderboardRowDto> Rows)> GetLeaderboardAsync(long userId, int limit) =>
        _connectionFactory.QueryLeaderboardAsync(
            "SELECT * FROM sp_get_prediction_leaderboard(@UserId, @Limit)",
            new { UserId = userId, Limit = limit });

    private static QuestionDto ToDto(Row row) => new()
    {
        IsOpen = row.IsOpen,
        LocksAtUtc = row.LocksAtUtc,
        Answer = Answers.ToDto(row.AnswerTeamId, row.Status, row.Points)
    };

    private sealed class Row
    {
        public string Question { get; set; } = string.Empty;
        public bool IsOpen { get; set; }
        public DateTime LocksAtUtc { get; set; }
        public long? AnswerTeamId { get; set; }
        public string? Status { get; set; }
        public int? Points { get; set; }
    }
}
