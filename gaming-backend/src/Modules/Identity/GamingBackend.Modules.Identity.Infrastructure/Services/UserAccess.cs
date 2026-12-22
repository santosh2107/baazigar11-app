using Dapper;
using GamingBackend.Modules.Identity.Application.Interfaces;
using GamingBackend.Modules.Identity.Domain.Entities;
using GamingBackend.Shared.Infrastructure.Database;
using Microsoft.Extensions.Caching.Memory;

namespace GamingBackend.Modules.Identity.Infrastructure.Services;

/// <summary>
/// Reads the user's status from the database. An allowed user is remembered for a short time, so most requests
/// don't need the database. Blocking or deleting on this server takes effect at once. With several servers,
/// another server notices within <see cref="RememberFor"/>.
/// </summary>
public class UserAccess : IUserAccess
{
    public static readonly TimeSpan RememberFor = TimeSpan.FromSeconds(30);

    private readonly IDbConnectionFactory _connectionFactory;
    private readonly IMemoryCache _cache;

    public UserAccess(IDbConnectionFactory connectionFactory, IMemoryCache cache)
    {
        _connectionFactory = connectionFactory;
        _cache = cache;
    }

    public async Task<bool> IsAllowedAsync(long userId)
    {
        if (_cache.TryGetValue(Key(userId), out _)) return true;

        using var connection = _connectionFactory.CreateConnection();
        var status = await connection.ExecuteScalarAsync<short?>("SELECT sp_get_user_status(@UserId)", new { UserId = userId });
        var allowed = status is (short)UserStatus.Active or (short)UserStatus.PendingVerification;
        if (allowed) _cache.Set(Key(userId), true, RememberFor);
        return allowed;
    }

    public void Forget(long userId) => _cache.Remove(Key(userId));

    private static string Key(long userId) => $"user-access:{userId}";
}
