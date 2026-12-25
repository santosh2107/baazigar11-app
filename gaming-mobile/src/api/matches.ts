import { apiClient } from './client';
import type { Match, MatchPlayer, MatchStatus } from '../types/cricket';

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

/** Completed also includes cancelled matches. */
export async function fetchMatches(status?: MatchStatus): Promise<Match[]> {
  const response = await apiClient.get<ApiEnvelope<Match[]>>('/api/matches', {
    params: status ? { status } : undefined,
  });
  return response.data.data;
}

export async function fetchMatch(matchId: number): Promise<Match> {
  const response = await apiClient.get<ApiEnvelope<Match>>(`/api/matches/${matchId}`);
  return response.data.data;
}

export async function fetchMatchPlayers(matchId: number): Promise<MatchPlayer[]> {
  const response = await apiClient.get<ApiEnvelope<MatchPlayer[]>>(`/api/matches/${matchId}/players`);
  return response.data.data;
}
