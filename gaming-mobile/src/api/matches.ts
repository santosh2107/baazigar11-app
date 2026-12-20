import { apiClient } from './client';
import type { Match, MatchStatus } from '../types/cricket';

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export async function fetchMatches(status?: MatchStatus): Promise<Match[]> {
  const response = await apiClient.get<ApiEnvelope<Match[]>>('/api/matches', {
    params: status ? { status } : undefined,
  });
  return response.data.data;
}
