using Dapper;
using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Shared.Infrastructure.Database;

namespace GamingBackend.Modules.Cricket.Infrastructure.Repositories;

/// <summary>Calls the PostgreSQL functions in database/007_user_team_functions.sql.</summary>
public class UserTeamRepository : IUserTeamRepository
{
    private readonly IDbConnectionFactory _connectionFactory;

    public UserTeamRepository(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<UserTeamDto?> GetAsync(long userId, long matchId)
    {
        using var connection = _connectionFactory.CreateConnection();
        return await connection.QueryFirstOrDefaultAsync<UserTeamDto>(
            "SELECT * FROM sp_get_user_team(@UserId, @MatchId)",
            new { UserId = userId, MatchId = matchId });
    }

    // Arrays go through CAST and text, because Dapper expands an array parameter into a list of values.
    public Task SaveAsync(long userId, long matchId, SaveUserTeamRequest team) =>
        _connectionFactory.WithRulesAsync(connection => connection.ExecuteAsync(
            "SELECT sp_save_user_team(@UserId, @MatchId, CAST(@PlayerIds AS BIGINT[]), @CaptainId, @ViceCaptainId)",
            new { UserId = userId, MatchId = matchId, PlayerIds = ToArrayText(team.PlayerIds), team.CaptainId, team.ViceCaptainId }));

    public async Task<List<string>> GetPlayerNamesAsync(long[] playerIds)
    {
        using var connection = _connectionFactory.CreateConnection();
        var names = await connection.QueryAsync<string>(
            "SELECT * FROM sp_get_player_names(CAST(@PlayerIds AS BIGINT[]))",
            new { PlayerIds = ToArrayText(playerIds) });
        return names.ToList();
    }

    private static string ToArrayText(long[] ids) => $"{{{string.Join(',', ids)}}}";
}
