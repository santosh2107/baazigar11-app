using GamingBackend.Modules.Cricket.Application;
using GamingBackend.Modules.Cricket.Application.Fixtures;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Modules.Cricket.Application.Services;
using GamingBackend.Modules.Cricket.Infrastructure.Repositories;
using Microsoft.Extensions.DependencyInjection;

namespace GamingBackend.Modules.Cricket.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddCricketModule(this IServiceCollection services)
    {
        services.AddScoped<IMatchRepository, MatchRepository>();
        services.AddScoped<IMatchService, MatchService>();
        services.AddScoped<IUserTeamRepository, UserTeamRepository>();
        services.AddScoped<IUserTeamService, UserTeamService>();
        services.AddScoped<IResultRepository, ResultRepository>();
        services.AddScoped<IResultService, ResultService>();

        // Matches now come from our own database. The provider is the seam for the cricket API sync.
        services.AddSingleton<ICricketDataProvider, MockCricketDataProvider>();

        return services;
    }
}
