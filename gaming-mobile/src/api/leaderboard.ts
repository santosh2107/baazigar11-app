import { apiClient } from './client';
import type { Leaderboard } from '../types/cricket';

export async function fetchLeaderboard(matchId: number): Promise<Leaderboard> {
  const response = await apiClient.get<{ data: Leaderboard }>(`/api/matches/${matchId}/leaderboard`);
  return response.data.data;
}
