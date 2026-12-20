using Dapper;
using GamingBackend.Modules.Identity.Application.Interfaces;
using GamingBackend.Modules.Identity.Domain.Entities;
using GamingBackend.Shared.Infrastructure.Database;

namespace GamingBackend.Modules.Identity.Infrastructure.Repositories;

public class RefreshTokenRepository : IRefreshTokenRepository
{
    private readonly IDbConnectionFactory _connectionFactory;

    public RefreshTokenRepository(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<long> CreateAsync(RefreshToken refreshToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        return await connection.QuerySingleAsync<long>(
            "SELECT * FROM sp_create_refresh_token(@UserId, @Token, @ExpiresAt)",
            new
            {
                refreshToken.UserId,
                refreshToken.Token,
                refreshToken.ExpiresAt
            });
    }

    public async Task<RefreshToken?> GetByTokenAsync(string token)
    {
        using var connection = _connectionFactory.CreateConnection();
        return await connection.QueryFirstOrDefaultAsync<RefreshToken>(
            "SELECT * FROM sp_get_refresh_token(@Token)",
            new { Token = token });
    }

    public async Task RevokeAsync(string token)
    {
        using var connection = _connectionFactory.CreateConnection();
        await connection.ExecuteAsync(
            "SELECT sp_revoke_refresh_token(@Token)",
            new { Token = token });
    }

    public async Task<int> PurgeExpiredAsync()
    {
        using var connection = _connectionFactory.CreateConnection();
        return await connection.QuerySingleAsync<int>(
            "SELECT * FROM sp_purge_expired_refresh_tokens()");
    }
}
