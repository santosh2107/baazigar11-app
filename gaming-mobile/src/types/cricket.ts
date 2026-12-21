export type MatchStatus = 'Upcoming' | 'Live' | 'Completed' | 'Cancelled';
export type PlayerRole = 'WK' | 'BAT' | 'AR' | 'BOWL';

export interface Team {
  id: number;
  name: string;
  shortName: string;
}

export interface Match {
  id: number;
  title: string;
  format: string;
  teamA: Team;
  teamB: Team;
  startTimeUtc: string;
  status: MatchStatus;
  scoreSummary: string | null;
  venue: string;
  updatedAtUtc: string;
  /** True once both sides have enough players to pick a fantasy team from. */
  squadsReady: boolean;
}

export interface MatchPlayer {
  playerId: number;
  teamId: number;
  name: string;
  role: PlayerRole;
  credits: number;
}
