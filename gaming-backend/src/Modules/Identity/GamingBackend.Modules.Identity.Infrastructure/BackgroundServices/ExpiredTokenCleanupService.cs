using GamingBackend.Modules.Identity.Application.Interfaces;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace GamingBackend.Modules.Identity.Infrastructure.BackgroundServices;

/// <summary>Periodically purges expired/revoked refresh tokens so the table doesn't grow unbounded.</summary>
public class ExpiredTokenCleanupService : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromHours(6);
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<ExpiredTokenCleanupService> _logger;

    public ExpiredTokenCleanupService(IServiceScopeFactory scopeFactory, ILogger<ExpiredTokenCleanupService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var refreshTokenRepository = scope.ServiceProvider.GetRequiredService<IRefreshTokenRepository>();
                var purgedCount = await refreshTokenRepository.PurgeExpiredAsync();
                _logger.LogInformation("Purged {PurgedCount} expired refresh tokens.", purgedCount);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to purge expired refresh tokens.");
            }

            await Task.Delay(Interval, stoppingToken);
        }
    }
}
