import { apiClient } from './client';
import type { UserTeam } from '../types/cricket';

/** Null when the user has no team for this match. */
export async function fetchMyTeam(matchId: number): Promise<UserTeam | null> {
  const response = await apiClient.get<{ data: UserTeam | null }>(`/api/matches/${matchId}/my-team`);
  return response.data.data;
}

export type TeamSelection = Pick<UserTeam, 'playerIds' | 'captainId' | 'viceCaptainId'>;

/** Creates the team or replaces the saved one, so trying again after a lost connection is safe. */
export async function saveMyTeam(matchId: number, team: TeamSelection): Promise<UserTeam> {
  const response = await apiClient.put<{ data: UserTeam }>(`/api/matches/${matchId}/my-team`, team, { timeout: 15000 });
  return response.data.data;
}
