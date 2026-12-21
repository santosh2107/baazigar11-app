import type { Match, MatchPlayer, PlayerRole, Team } from '../types/cricket';

// The same rules as FantasyTeamRules.cs. The server checks them again on every save.
export const TEAM_SIZE = 11;
export const MAX_CREDITS = 100;
export const MAX_FROM_ONE_TEAM = 7;

export const ROLES: PlayerRole[] = ['WK', 'BAT', 'AR', 'BOWL'];
export const ROLE_NAMES: Record<PlayerRole, string> = {
  WK: 'wicket-keeper',
  BAT: 'batter',
  AR: 'all-rounder',
  BOWL: 'bowler',
};

export const teamOf = ({ teamId }: { teamId: number }, { teamA, teamB }: Match): Team =>
  teamId === teamA.id ? teamA : teamB;

export const totalCredits = (players: MatchPlayer[]) => players.reduce((sum, player) => sum + player.credits, 0);

const countFrom = (teamId: number, players: MatchPlayer[]) => players.filter((p) => p.teamId === teamId).length;

/** Why this player can't be added to the chosen ones, or null if they can. */
export function whyNotAdd(player: MatchPlayer, chosen: MatchPlayer[]): string | null {
  if (chosen.length >= TEAM_SIZE) return `You already have ${TEAM_SIZE} players. Remove one first.`;
  if (countFrom(player.teamId, chosen) >= MAX_FROM_ONE_TEAM)
    return `You can choose up to ${MAX_FROM_ONE_TEAM} players from one team.`;
  if (totalCredits(chosen) + player.credits > MAX_CREDITS)
    return `Not enough credits. You have ${(MAX_CREDITS - totalCredits(chosen)).toFixed(1)} left.`;
  return null;
}

/** The first thing still to fix before choosing a captain, or null if the 11 are ready. */
export function nextProblem(match: Match, chosen: MatchPlayer[]): string | null {
  const over = [match.teamA, match.teamB].find((team) => countFrom(team.id, chosen) > MAX_FROM_ONE_TEAM);
  if (over) return `Choose up to ${MAX_FROM_ONE_TEAM} players from ${over.name}.`;
  if (totalCredits(chosen) > MAX_CREDITS)
    return `Your team is ${(totalCredits(chosen) - MAX_CREDITS).toFixed(1)} credits over the limit.`;

  const missing = ROLES.filter((role) => !chosen.some((player) => player.role === role));
  const placesLeft = TEAM_SIZE - chosen.length;
  if (missing.length > 0 && placesLeft <= missing.length) return `Choose at least 1 ${ROLE_NAMES[missing[0]]}.`;
  if (placesLeft > 0) return `Choose ${placesLeft} more ${placesLeft === 1 ? 'player' : 'players'}.`;
  return null;
}
