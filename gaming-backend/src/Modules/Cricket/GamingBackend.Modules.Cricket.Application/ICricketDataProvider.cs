using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application;

/// <summary>
/// Provider-independent seam for cricket data. Backed by <see cref="Fixtures.MockCricketDataProvider"/>
/// for Sprint 1; a future sprint swaps in an EntitySport or Roanuz-backed implementation without
/// touching any calling code. Do not assume either provider's real response shape here.
/// </summary>
public interface ICricketDataProvider
{
    Task<List<MatchDto>> GetMatchesAsync(MatchStatus? status = null);
    Task<MatchDto?> GetMatchByIdAsync(string matchId);
    Task<List<PlayerDto>> GetPlayersByTeamAsync(string teamId);
}
