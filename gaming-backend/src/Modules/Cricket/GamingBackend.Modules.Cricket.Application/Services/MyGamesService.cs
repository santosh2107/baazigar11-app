using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;

namespace GamingBackend.Modules.Cricket.Application.Services;

public class MyGamesService : IMyGamesService
{
    private const int MaxGames = 100;

    private readonly IMatchRepository _matches;
    private readonly IMyGamesRepository _games;

    public MyGamesService(IMatchRepository matches, IMyGamesRepository games)
    {
        _matches = matches;
        _games = games;
    }

    public async Task<List<MyGameDto>> GetAsync(long userId)
    {
        var games = await _games.GetAsync(userId, MaxGames);
        if (games.Count == 0) return games;

        var matches = (await _matches.GetMatchesAsync(games.Select(g => g.Match.Id).ToArray())).ToDictionary(m => m.Id);
        foreach (var game in games) game.Match = matches[game.Match.Id];
        return games;
    }

    public Task<MyPointsDto> GetPointsAsync(long userId) => _games.GetPointsAsync(userId);
}
