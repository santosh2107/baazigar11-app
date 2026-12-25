import { apiClient } from './client';
import type { UserProfile } from './auth';

export interface MyPoints {
  /** From matches whose points are final. */
  fantasyPoints: number;
  predictionPoints: number;
  totalPoints: number;
}

export async function fetchMyPoints(): Promise<MyPoints> {
  const response = await apiClient.get<{ data: MyPoints }>('/api/my-points');
  return response.data.data;
}

/** Saves the name and returns the profile with it. */
export async function updateName(fullName: string): Promise<UserProfile> {
  const response = await apiClient.put<{ data: UserProfile }>('/api/users/me', { fullName });
  return response.data.data;
}

/** Removes the name, number and email for good. Past teams stay on leaderboards as "Deleted player". */
export async function deleteAccount(): Promise<void> {
  await apiClient.delete('/api/users/me');
}
