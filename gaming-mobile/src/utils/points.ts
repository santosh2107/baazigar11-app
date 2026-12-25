import type { Match, UserTeam } from '../types/cricket';

export const hasStarted = (match: Match) => match.status === 'Live' || match.status === 'Completed';

export const pointsCanChange = (match: Match) => hasStarted(match) && !match.isFinal;

/** The server works out the team total. This is only for showing one player's share of it. */
export function multiplier(playerId: number, team: UserTeam): number {
  if (playerId === team.captainId) return 2;
  if (playerId === team.viceCaptainId) return 1.5;
  return 1;
}

export const formatPoints = (points: number) => (Number.isInteger(points) ? String(points) : points.toFixed(1));

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

export const formatTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
