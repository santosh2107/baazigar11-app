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
  /** Null means not entered yet, unless noToss or noWinner is set. */
  tossWinnerId: number | null;
  noToss: boolean;
  winnerId: number | null;
  noWinner: boolean;
  /** True once the admin has checked the result. */
  isFinal: boolean;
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
  /** Null until it is known who plays. */
  inPlayingXi: boolean | null;
  /** Before the captain's or vice-captain's multiplier. */
  points: number;
}

/** The user's fantasy team for one match. */
export interface UserTeam {
  playerIds: number[];
  captainId: number;
  viceCaptainId: number;
  totalPoints: number;
  updatedAtUtc: string;
}

export interface LeaderboardRow {
  rank: number;
  name: string;
  points: number;
  isMe: boolean;
}

/** The top 100 of a match, plus the user's own row if it is lower. */
export interface Leaderboard {
  joined: number;
  match: Match;
  rows: LeaderboardRow[];
}
