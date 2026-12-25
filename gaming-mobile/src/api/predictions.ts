import { apiClient } from './client';
import type { Predictions, Ranking } from '../types/cricket';

export type QuestionName = 'winner' | 'toss';

export async function fetchPredictions(matchId: number): Promise<Predictions> {
  const response = await apiClient.get<{ data: Predictions }>(`/api/matches/${matchId}/predictions`);
  return response.data.data;
}

/** Saves or replaces one answer, so trying again after a lost connection is safe. The other answer stays as it is. */
export async function savePrediction(matchId: number, question: QuestionName, teamId: number): Promise<Predictions> {
  const response = await apiClient.put<{ data: Predictions }>(
    `/api/matches/${matchId}/predictions`,
    question === 'winner' ? { winnerTeamId: teamId } : { tossTeamId: teamId },
    { timeout: 15000 },
  );
  return response.data.data;
}

/** Prediction points over all matches. */
export async function fetchPredictionRanking(): Promise<Ranking> {
  const response = await apiClient.get<{ data: Ranking }>('/api/predictions/leaderboard');
  return response.data.data;
}
