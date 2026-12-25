import { apiClient } from './client';
import type { MyGame } from '../types/cricket';

/** Live matches first, then upcoming, then past ones from new to old. */
export async function fetchMyGames(): Promise<MyGame[]> {
  const response = await apiClient.get<{ data: MyGame[] }>('/api/my-games');
  return response.data.data;
}
