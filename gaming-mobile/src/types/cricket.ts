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

/** The top 100, plus the user's own row if it is lower. */
export interface Ranking {
  joined: number;
  rows: LeaderboardRow[];
}

export interface Leaderboard extends Ranking {
  match: Match;
}

/** Void: the question got no result, so the answer doesn't count. */
export type AnswerStatus = 'Pending' | 'Correct' | 'Wrong' | 'Void';

/** The team the user chose for one question. */
export interface Answer {
  teamId: number;
  status: AnswerStatus;
  points: number;
}

export interface Question {
  isOpen: boolean;
  locksAtUtc: string;
  answer: Answer | null;
}

/** Who wins the match, and who wins the toss. */
export interface Predictions {
  match: Match;
  winner: Question;
  toss: Question;
}

/** What the user has in one match. Everything except the match can be null, but never all of it. */
export interface MyGame {
  match: Match;
  /** Points and rank are null before the match starts, and when it was cancelled. */
  team: { points: number | null; rank: number | null } | null;
  winner: Answer | null;
  toss: Answer | null;
}
