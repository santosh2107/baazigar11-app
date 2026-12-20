using GamingBackend.Modules.Identity.Application.Interfaces;
using GamingBackend.Modules.Identity.Infrastructure.Settings;
using GamingBackend.Shared.Infrastructure.Caching;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace GamingBackend.Modules.Identity.Infrastructure.Services;

/// <summary>
/// Development-only OTP provider. Generates a random OTP, stores it in Redis, and logs it
/// instead of sending a real SMS. Swap this for a real SMS gateway provider before going live;
/// IOtpService is the seam the rest of the app depends on, so no other code needs to change.
/// </summary>
public class DevOtpProvider : IOtpService
{
    private readonly ICacheService _cache;
    private readonly OtpSettings _settings;
    private readonly ILogger<DevOtpProvider> _logger;
    private static readonly Random Random = new();

    public DevOtpProvider(ICacheService cache, IOptions<OtpSettings> settings, ILogger<DevOtpProvider> logger)
    {
        _cache = cache;
        _settings = settings.Value;
        _logger = logger;
    }

    public int OtpExpirySeconds => _settings.ExpirySeconds;

    public async Task<string> GenerateAndSendOtpAsync(string mobileNumber)
    {
        var otp = GenerateOtp();
        var key = CacheKey(mobileNumber);
        await _cache.SetStringAsync(key, otp, TimeSpan.FromSeconds(_settings.ExpirySeconds));

        _logger.LogInformation("[DEV OTP] {MobileNumber} -> {Otp} (expires in {ExpirySeconds}s)",
            mobileNumber, otp, _settings.ExpirySeconds);

        return otp;
    }

    public async Task<bool> VerifyOtpAsync(string mobileNumber, string otp)
    {
        var key = CacheKey(mobileNumber);
        var storedOtp = await _cache.GetStringAsync(key);
        if (storedOtp is null || storedOtp != otp)
        {
            return false;
        }

        await _cache.RemoveAsync(key);
        return true;
    }

    private string GenerateOtp()
    {
        var min = (int)Math.Pow(10, _settings.Length - 1);
        var max = (int)Math.Pow(10, _settings.Length) - 1;
        return Random.Next(min, max + 1).ToString();
    }

    private static string CacheKey(string mobileNumber) => $"otp:{mobileNumber}";
}
