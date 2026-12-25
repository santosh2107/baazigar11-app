using Dapper;
using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Shared.Infrastructure.Database;

namespace GamingBackend.Modules.Cricket.Infrastructure.Repositories;

/// <summary>Calls sp_get_my_games in database/009_prediction_functions.sql, and sp_get_my_points in 010_user_functions.sql.</summary>
public class MyGamesRepository : IMyGamesRepository
{
    private readonly IDbConnectionFactory _connectionFactory;

    public MyGamesRepository(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<List<MyGameDto>> GetAsync(long userId, int limit)
    {
        using var connection = _connectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<Row>(
            "SELECT * FROM sp_get_my_games(@UserId, @Limit)",
            new { UserId = userId, Limit = limit });
        return rows.Select(row => new MyGameDto
        {
            Match = new GameMatchDto { Id = row.MatchId },
            Team = row.HasTeam ? new MyGameTeamDto { Points = row.TeamPoints, Rank = row.TeamRank } : null,
            Winner = Answers.ToDto(row.WinnerAnswerTeamId, row.WinnerStatus, row.WinnerPoints),
            Toss = Answers.ToDto(row.TossAnswerTeamId, row.TossStatus, row.TossPoints)
        }).ToList();
    }

    public async Task<MyPointsDto> GetPointsAsync(long userId)
    {
        using var connection = _connectionFactory.CreateConnection();
        return await connection.QuerySingleAsync<MyPointsDto>(
            "SELECT * FROM sp_get_my_points(@UserId)", new { UserId = userId });
    }

    private sealed class Row
    {
        public long MatchId { get; set; }
        public bool HasTeam { get; set; }
        public decimal? TeamPoints { get; set; }
        public int? TeamRank { get; set; }
        public long? WinnerAnswerTeamId { get; set; }
        public string? WinnerStatus { get; set; }
        public int? WinnerPoints { get; set; }
        public long? TossAnswerTeamId { get; set; }
        public string? TossStatus { get; set; }
        public int? TossPoints { get; set; }
    }
}
