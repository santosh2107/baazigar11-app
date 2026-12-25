using System.Globalization;
using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Application.Services;

/// <summary>What makes a fantasy team valid. The app checks the same rules while the user picks.</summary>
public static class FantasyTeamRules
{
    public const int TeamSize = 11;
    public const int MaxFromOneTeam = 7;
    public const decimal MaxCredits = 100m;

    private static readonly (PlayerRole Role, string Name)[] Roles =
    {
        (PlayerRole.WK, "wicket-keeper"),
        (PlayerRole.BAT, "batter"),
        (PlayerRole.AR, "all-rounder"),
        (PlayerRole.BOWL, "bowler")
    };

    /// <summary>Lists every broken rule at once. <paramref name="players"/> are the chosen players of this match.</summary>
    public static List<string> FindProblems(
        GameMatchDto match, IReadOnlyCollection<MatchPlayerDto> players, SaveUserTeamRequest team)
    {
        var problems = new List<string>();
        var different = team.PlayerIds.Distinct().Count();

        if (different != team.PlayerIds.Length)
            problems.Add("The same player is chosen twice.");
        if (different != TeamSize)
            problems.Add($"Choose exactly {TeamSize} players. You have {different}.");

        var credits = players.Sum(p => p.Credits);
        if (credits > MaxCredits)
            problems.Add(string.Create(CultureInfo.InvariantCulture,
                $"This team costs {credits:0.0} credits. The limit is {MaxCredits:0}."));

        foreach (var (role, name) in Roles)
        {
            if (players.All(p => p.Role != role))
                problems.Add($"Choose at least 1 {name}.");
        }

        foreach (var side in new[] { match.TeamA, match.TeamB })
        {
            var count = players.Count(p => p.TeamId == side.Id);
            if (count > MaxFromOneTeam)
                problems.Add($"You can choose up to {MaxFromOneTeam} players from one team. You have {count} from {side.Name}.");
        }

        if (!team.PlayerIds.Contains(team.CaptainId))
            problems.Add("Choose a captain from your team.");
        if (!team.PlayerIds.Contains(team.ViceCaptainId))
            problems.Add("Choose a vice-captain from your team.");
        else if (team.CaptainId == team.ViceCaptainId)
            problems.Add("The captain and vice-captain must be different players.");

        return problems;
    }
}
