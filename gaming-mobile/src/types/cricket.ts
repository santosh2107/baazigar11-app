export type MatchStatus = 'Upcoming' | 'Live' | 'Completed';

export interface Team {
  id: string;
  name: string;
  shortName: string;
  logoUrl: string;
}

export interface Match {
  id: string;
  title: string;
  format: string;
  teamA: Team;
  teamB: Team;
  startTimeUtc: string;
  status: MatchStatus;
  scoreSummary?: string;
  venue: string;
}
