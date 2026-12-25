using GamingBackend.Modules.Identity.Application.Interfaces;
using GamingBackend.Modules.Identity.Application.Services;
using GamingBackend.Modules.Identity.Infrastructure.BackgroundServices;
using GamingBackend.Modules.Identity.Infrastructure.Repositories;
using GamingBackend.Modules.Identity.Infrastructure.Services;
using GamingBackend.Modules.Identity.Infrastructure.Settings;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace GamingBackend.Modules.Identity.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddIdentityModule(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<JwtSettings>(configuration.GetSection("Jwt"));
        services.Configure<OtpSettings>(configuration.GetSection("Otp"));

        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();

        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<IJwtTokenService, JwtTokenService>();
        services.AddScoped<IOtpService, DevOtpProvider>();

        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUserAdminRepository, UserAdminRepository>();
        services.AddScoped<IUserAdminService, UserAdminService>();
        services.AddScoped<IProfileService, ProfileService>();

        services.AddMemoryCache();
        services.AddSingleton<IUserAccess, UserAccess>();

        services.AddHostedService<ExpiredTokenCleanupService>();

        return services;
    }
}
