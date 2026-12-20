namespace GamingBackend.Shared.Infrastructure.Caching;

public interface ICacheService
{
    Task<string?> GetStringAsync(string key);
    Task SetStringAsync(string key, string value, TimeSpan expiry);
    Task RemoveAsync(string key);
    Task<bool> ExistsAsync(string key);
}
