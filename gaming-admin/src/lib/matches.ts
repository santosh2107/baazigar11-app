import axios from "axios";
import { useAuthStore } from "../store/authStore";
import { apiClient } from "./apiClient";

export type MatchStatus = "Upcoming" | "Live" | "Completed" | "Cancelled";

export const ROLES = ["WK", "BAT", "AR", "BOWL"] as const;
export type PlayerRole = (typeof ROLES)[number];

export interface Team {
  id: number;
  name: string;
  shortName: string;
}

export interface AdminMatch {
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
  isFinal: boolean;
  /** The toss question has reached its lock. A later start time alone doesn't open it again. */
  tossClosed: boolean;
  updatedAtUtc: string;
  squadsReady: boolean;
  teamAPlayers: number;
  teamBPlayers: number;
  userTeams: number;
  predictions: number;
}

interface StatNumbers {
  runs: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  wickets: number;
  catches: number;
  stumpings: number;
  runOuts: number;
}

export interface PlayerStats extends StatNumbers {
  playerId: number;
  played: boolean;
}

export interface MatchResultInput {
  players: PlayerStats[];
  tossWinnerId: number | null;
  noToss: boolean;
  winnerId: number | null;
  noWinner: boolean;
}

export interface MatchPlayer extends StatNumbers {
  playerId: number;
  teamId: number;
  name: string;
  role: PlayerRole;
  credits: number;
  inPlayingXi: boolean | null;
  points: number;
  pickedBy: number;
}

export interface MatchInput {
  teamA: Pick<Team, "name" | "shortName">;
  teamB: Pick<Team, "name" | "shortName">;
  format: string;
  venue: string;
  startTimeUtc: string;
  allowPastStart: boolean;
  reopenToss?: boolean;
  scoreSummary?: string | null;
  status?: MatchStatus;
}

export interface SquadPlayer {
  playerId?: number;
  teamId: number;
  name: string;
  role: PlayerRole;
  credits: number | null;
}

const data = <T>(request: Promise<{ data: { data: T } }>) => request.then((res) => res.data.data);

export const matchApi = {
  list: () => data<AdminMatch[]>(apiClient.get("/api/admin/matches")),
  get: (id: string) => data<AdminMatch>(apiClient.get(`/api/admin/matches/${id}`)),
  players: (id: string) => data<MatchPlayer[]>(apiClient.get(`/api/admin/matches/${id}/players`)),
  teams: () => data<Team[]>(apiClient.get("/api/admin/teams")),
  create: (input: MatchInput) => data<AdminMatch>(apiClient.post("/api/admin/matches", input)),
  update: (id: number, input: MatchInput) => data<AdminMatch>(apiClient.put(`/api/admin/matches/${id}`, input)),
  savePlayers: (id: number, players: SquadPlayer[]) =>
    data<MatchPlayer[]>(apiClient.put(`/api/admin/matches/${id}/players`, { players })),
  /** Players left out of the list keep their saved stats. */
  saveResult: (id: number, input: MatchResultInput) =>
    data<MatchPlayer[]>(apiClient.put(`/api/admin/matches/${id}/result`, input)),
  finalize: (id: number) => data<AdminMatch>(apiClient.post(`/api/admin/matches/${id}/finalize`)),
};

/** Changes only the status, keeping every other saved detail as it is. */
export function setMatchStatus(match: AdminMatch, status: MatchStatus) {
  const { teamA, teamB, format, venue, startTimeUtc, scoreSummary } = match;
  return matchApi.update(match.id, {
    teamA, teamB, format, venue, startTimeUtc, scoreSummary, status, allowPastStart: false,
  });
}

/** The backend's own explanation, one line per problem. */
export function apiErrors(error: unknown): string[] {
  if (axios.isAxiosError(error)) {
    if (!error.response) return ["Could not reach the backend. Check that the API is running."];
    if (error.response.status === 403) return ["Your role isn't allowed to do this."];
    const body = error.response.data as { message?: string; errors?: string[] } | undefined;
    if (body?.errors?.length) return body.errors;
    if (body?.message) return [body.message];
  }
  return ["Something went wrong. Please try again."];
}

/** Support Executive can look but not change. The backend enforces the same rule. */
export function useCanEditMatches() {
  return useAuthStore((s) => s.user?.roles.some((r) => r === "SuperAdmin" || r === "GameManager") ?? false);
}

export const statusTone = (status: MatchStatus) =>
  status === "Live" ? "danger" : status === "Upcoming" ? "warning" : "neutral";

export const statusLabel = (match: AdminMatch) =>
  match.status === "Completed" && !match.isFinal ? "Completed, not final" : match.status;

/** ISO time to the value of a datetime-local input, in this computer's time zone. */
export function toLocalInput(iso: string) {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export const hasPassed = (time: string) => new Date(time).getTime() <= Date.now();

const ROLE_WORDS: Record<string, PlayerRole> = {
  wk: "WK", keeper: "WK", wicketkeeper: "WK", wkbat: "WK",
  bat: "BAT", batter: "BAT", batsman: "BAT",
  ar: "AR", allrounder: "AR",
  bowl: "BOWL", bowler: "BOWL",
};

export const creditsProblem = (credits: number | null) =>
  credits !== null && !(credits >= 4 && credits <= 12 && Number.isInteger(credits * 2))
    ? "credits must be from 4 to 12, in steps of 0.5"
    : null;

const cleanName = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();
export const sameName = (a: string, b: string) => cleanName(a) === cleanName(b);

/** Reads pasted lines of "name, role, credits". Credits may be left out. Lists every bad line. */
export function parseSquad(text: string, existingNames: string[]) {
  const players: { name: string; role: PlayerRole; credits: number | null }[] = [];
  const problems: string[] = [];

  const read = (line: string): string | null => {
    const [name = "", roleWord = "", creditsText = "", ...extra] = line.split(/[,\t]/).map((part) => part.trim());
    const role = ROLE_WORDS[roleWord.toLowerCase().replace(/[^a-z]/g, "")];
    const credits = creditsText === "" ? null : Number(creditsText);

    if (!name) return "the name is missing";
    if (name.length > 100) return "the name can have up to 100 characters";
    if (!role) return "the role must be WK, BAT, AR or BOWL";
    if (extra.some(Boolean)) return "use only: name, role, credits";
    if (creditsProblem(credits)) return creditsProblem(credits);
    if ([...existingNames, ...players.map((p) => p.name)].some((other) => sameName(other, name)))
      return "this player is already in the squad";
    players.push({ name, role, credits });
    return null;
  };

  text.split(/\r?\n/).forEach((line, index) => {
    const problem = line.trim() ? read(line) : null;
    if (problem) problems.push(`Line ${index + 1} (${line.trim().slice(0, 40)}): ${problem}`);
  });

  return { players, problems };
}
