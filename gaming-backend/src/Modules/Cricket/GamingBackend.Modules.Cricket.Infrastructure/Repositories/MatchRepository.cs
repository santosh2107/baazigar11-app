using System.Data;
using System.Text.Json;
using System.Text.Json.Serialization;
using Dapper;
using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Shared.Infrastructure.Database;

namespace GamingBackend.Modules.Cricket.Infrastructure.Repositories;

/// <summary>Calls the PostgreSQL functions in database/006_match_functions.sql.</summary>
public class MatchRepository : IMatchRepository
{
    private const int MinPlayersPerTeam = 11;

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly IDbConnectionFactory _connectionFactory;

    public MatchRepository(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<List<GameMatchDto>> GetMatchesAsync(MatchStatus? status, int limit)
    {
        using var connection = _connectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<MatchRow>(
            "SELECT * FROM sp_get_matches(@Status, @Limit)",
            new { Status = ToDb(status), Limit = limit });
        return rows.Select(ToDto<GameMatchDto>).ToList();
    }

    public async Task<List<GameMatchDto>> GetMatchesAsync(IReadOnlyCollection<long> matchIds)
    {
        using var connection = _connectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<MatchRow>(
            "SELECT * FROM sp_get_matches_by_id(CAST(@MatchIds AS BIGINT[]))",
            new { MatchIds = PostgresArray.From(matchIds) });
        return rows.Select(ToDto<GameMatchDto>).ToList();
    }

    public async Task<GameMatchDto?> GetMatchAsync(long matchId)
    {
        using var connection = _connectionFactory.CreateConnection();
        var row = await connection.QueryFirstOrDefaultAsync<MatchRow>(
            "SELECT * FROM sp_get_match(@MatchId)",
            new { MatchId = matchId });
        return row is null ? null : ToDto<GameMatchDto>(row);
    }

    public Task<List<MatchPlayerDto>> GetMatchPlayersAsync(long matchId) =>
        GetPlayersAsync<MatchPlayerDto>(matchId, countPicks: false);

    public async Task<List<AdminMatchDto>> GetAdminMatchesAsync(int limit)
    {
        using var connection = _connectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<MatchRow>(
            "SELECT * FROM sp_get_admin_matches(@Limit)",
            new { Limit = limit });
        return rows.Select(ToAdminDto).ToList();
    }

    public async Task<AdminMatchDto?> GetAdminMatchAsync(long matchId)
    {
        using var connection = _connectionFactory.CreateConnection();
        var row = await connection.QueryFirstOrDefaultAsync<MatchRow>(
            "SELECT * FROM sp_get_admin_match(@MatchId)",
            new { MatchId = matchId });
        return row is null ? null : ToAdminDto(row);
    }

    public Task<List<AdminMatchPlayerDto>> GetAdminMatchPlayersAsync(long matchId) =>
        GetPlayersAsync<AdminMatchPlayerDto>(matchId, countPicks: true);

    public async Task<List<MatchTeamDto>> GetTeamsAsync()
    {
        using var connection = _connectionFactory.CreateConnection();
        var teams = await connection.QueryAsync<MatchTeamDto>("SELECT * FROM sp_get_teams()");
        return teams.ToList();
    }

    public Task<long> CreateMatchAsync(CreateMatchRequest request) => _connectionFactory.WithRulesAsync(connection =>
        connection.QuerySingleAsync<long>(
            "SELECT * FROM sp_create_match(@TeamAName, @TeamAShort, @TeamBName, @TeamBShort, @Format, @Venue, @StartTime, @AllowPastStart)",
            MatchParameters(request)));

    public Task UpdateMatchAsync(long matchId, UpdateMatchRequest request)
    {
        var parameters = MatchParameters(request);
        parameters.Add("MatchId", matchId);
        parameters.Add("ScoreText", request.ScoreSummary, DbType.String);
        parameters.Add("Status", ToDb(request.Status), DbType.String);
        parameters.Add("ReopenToss", request.ReopenToss);

        return _connectionFactory.WithRulesAsync(connection => connection.ExecuteAsync(
            "SELECT sp_update_match(@MatchId, @TeamAName, @TeamAShort, @TeamBName, @TeamBShort, " +
            "@Format, @Venue, @StartTime, @AllowPastStart, @ScoreText, @Status, @ReopenToss)",
            parameters));
    }

    public Task SaveMatchPlayersAsync(long matchId, IReadOnlyList<SquadPlayerInput> players) =>
        _connectionFactory.WithRulesAsync(connection => connection.ExecuteAsync(
            "SELECT sp_save_match_players(@MatchId, CAST(@Players AS jsonb))",
            new { MatchId = matchId, Players = JsonSerializer.Serialize(players, JsonOptions) }));

    private async Task<List<T>> GetPlayersAsync<T>(long matchId, bool countPicks) where T : MatchPlayerDto
    {
        using var connection = _connectionFactory.CreateConnection();
        var players = await connection.QueryAsync<T>(
            "SELECT * FROM sp_get_match_players(@MatchId, @CountPicks)",
            new { MatchId = matchId, CountPicks = countPicks });
        return players.ToList();
    }

    private static DynamicParameters MatchParameters(CreateMatchRequest request) => new(new
    {
        TeamAName = request.TeamA.Name,
        TeamAShort = request.TeamA.ShortName,
        TeamBName = request.TeamB.Name,
        TeamBShort = request.TeamB.ShortName,
        request.Format,
        request.Venue,
        StartTime = request.StartTimeUtc!.Value.UtcDateTime,
        request.AllowPastStart
    });

    private static string? ToDb(MatchStatus? status) => status?.ToString().ToLowerInvariant();

    private static T ToDto<T>(MatchRow row) where T : GameMatchDto, new() => new()
    {
        Id = row.Id,
        Format = row.Format,
        TeamA = new MatchTeamDto { Id = row.TeamAId, Name = row.TeamAName, ShortName = row.TeamAShortName },
        TeamB = new MatchTeamDto { Id = row.TeamBId, Name = row.TeamBName, ShortName = row.TeamBShortName },
        StartTimeUtc = row.StartTimeUtc,
        Status = Enum.Parse<MatchStatus>(row.Status, ignoreCase: true),
        ScoreSummary = row.ScoreSummary,
        Venue = row.Venue,
        TossWinnerId = row.TossWinnerId,
        WinnerId = row.WinnerId,
        NoToss = row.NoToss,
        NoWinner = row.NoWinner,
        IsFinal = row.IsFinal,
        UpdatedAtUtc = row.UpdatedAtUtc,
        SquadsReady = row.TeamAPlayers >= MinPlayersPerTeam && row.TeamBPlayers >= MinPlayersPerTeam
    };

    private static AdminMatchDto ToAdminDto(MatchRow row)
    {
        var match = ToDto<AdminMatchDto>(row);
        match.TeamAPlayers = row.TeamAPlayers;
        match.TeamBPlayers = row.TeamBPlayers;
        match.UserTeams = row.UserTeams;
        match.Predictions = row.Predictions;
        match.TossClosed = row.TossClosed;
        return match;
    }

    /// <summary>One row of vw_matches or vw_admin_matches. Only the second has the last two columns.</summary>
    private sealed class MatchRow
    {
        public long Id { get; set; }
        public long TeamAId { get; set; }
        public string TeamAName { get; set; } = string.Empty;
        public string TeamAShortName { get; set; } = string.Empty;
        public long TeamBId { get; set; }
        public string TeamBName { get; set; } = string.Empty;
        public string TeamBShortName { get; set; } = string.Empty;
        public string Format { get; set; } = string.Empty;
        public string Venue { get; set; } = string.Empty;
        public DateTime StartTimeUtc { get; set; }
        public string Status { get; set; } = string.Empty;
        public string? ScoreSummary { get; set; }
        public long? TossWinnerId { get; set; }
        public long? WinnerId { get; set; }
        public bool NoToss { get; set; }
        public bool NoWinner { get; set; }
        public bool TossClosed { get; set; }
        public bool IsFinal { get; set; }
        public DateTime UpdatedAtUtc { get; set; }
        public int TeamAPlayers { get; set; }
        public int TeamBPlayers { get; set; }
        public int UserTeams { get; set; }
        public int Predictions { get; set; }
    }
}
