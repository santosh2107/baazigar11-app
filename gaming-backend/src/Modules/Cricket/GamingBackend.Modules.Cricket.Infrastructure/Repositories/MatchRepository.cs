using System.Data;
using System.Text.Json;
using System.Text.Json.Serialization;
using Dapper;
using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Shared.Common.Exceptions;
using GamingBackend.Shared.Infrastructure.Database;
using Npgsql;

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

    public async Task<List<AdminMatchDto>> GetMatchesAsync(MatchStatus? status, int limit)
    {
        using var connection = _connectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<MatchRow>(
            "SELECT * FROM sp_get_matches(@Status, @Limit)",
            new { Status = ToDb(status), Limit = limit });
        return rows.Select(ToDto).ToList();
    }

    public async Task<AdminMatchDto?> GetMatchAsync(long matchId)
    {
        using var connection = _connectionFactory.CreateConnection();
        var row = await connection.QueryFirstOrDefaultAsync<MatchRow>(
            "SELECT * FROM sp_get_match(@MatchId)",
            new { MatchId = matchId });
        return row is null ? null : ToDto(row);
    }

    public async Task<List<AdminMatchPlayerDto>> GetMatchPlayersAsync(long matchId)
    {
        using var connection = _connectionFactory.CreateConnection();
        var players = await connection.QueryAsync<AdminMatchPlayerDto>(
            "SELECT * FROM sp_get_match_players(@MatchId)",
            new { MatchId = matchId });
        return players.ToList();
    }

    public async Task<List<MatchTeamDto>> GetTeamsAsync()
    {
        using var connection = _connectionFactory.CreateConnection();
        var teams = await connection.QueryAsync<MatchTeamDto>("SELECT * FROM sp_get_teams()");
        return teams.ToList();
    }

    public Task<long> CreateMatchAsync(CreateMatchRequest request) => WithRulesAsync(connection =>
        connection.QuerySingleAsync<long>(
            "SELECT * FROM sp_create_match(@TeamAName, @TeamAShort, @TeamBName, @TeamBShort, @Format, @Venue, @StartTime, @AllowPastStart)",
            MatchParameters(request)));

    public Task UpdateMatchAsync(long matchId, UpdateMatchRequest request)
    {
        var parameters = MatchParameters(request);
        parameters.Add("MatchId", matchId);
        parameters.Add("ScoreText", request.ScoreSummary, DbType.String);
        parameters.Add("Status", ToDb(request.Status), DbType.String);

        return WithRulesAsync(connection => connection.ExecuteAsync(
            "SELECT sp_update_match(@MatchId, @TeamAName, @TeamAShort, @TeamBName, @TeamBShort, @Format, @Venue, @StartTime, @AllowPastStart, @ScoreText, @Status)",
            parameters));
    }

    public Task SaveMatchPlayersAsync(long matchId, IReadOnlyList<SquadPlayerInput> players) =>
        WithRulesAsync(connection => connection.ExecuteAsync(
            "SELECT sp_save_match_players(@MatchId, CAST(@Players AS jsonb))",
            new { MatchId = matchId, Players = JsonSerializer.Serialize(players, JsonOptions) }));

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

    /// <summary>Turns a rule broken inside a database function into the matching API error.</summary>
    private async Task<T> WithRulesAsync<T>(Func<IDbConnection, Task<T>> action)
    {
        using var connection = _connectionFactory.CreateConnection();
        try
        {
            return await action(connection);
        }
        catch (PostgresException ex) when (ex.SqlState is "GA400" or "GA404" or "GA409")
        {
            throw ex.SqlState switch
            {
                "GA404" => new NotFoundException(ex.MessageText),
                "GA409" => new ConflictException(ex.MessageText),
                _ => new ValidationAppException(ex.MessageText)
            };
        }
    }

    private static string? ToDb(MatchStatus? status) => status?.ToString().ToLowerInvariant();

    private static AdminMatchDto ToDto(MatchRow row) => new()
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
        IsFinal = row.IsFinal,
        UpdatedAtUtc = row.UpdatedAtUtc,
        SquadsReady = row.TeamAPlayers >= MinPlayersPerTeam && row.TeamBPlayers >= MinPlayersPerTeam,
        TeamAPlayers = row.TeamAPlayers,
        TeamBPlayers = row.TeamBPlayers,
        UserTeams = row.UserTeams,
        Predictions = row.Predictions
    };

    /// <summary>One row of vw_matches.</summary>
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
        public bool IsFinal { get; set; }
        public DateTime UpdatedAtUtc { get; set; }
        public int TeamAPlayers { get; set; }
        public int TeamBPlayers { get; set; }
        public int UserTeams { get; set; }
        public int Predictions { get; set; }
    }
}
