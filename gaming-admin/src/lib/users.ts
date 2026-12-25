import { useAuthStore } from "../store/authStore";
import { apiClient } from "./apiClient";

export type AccountStatus = "Pending" | "Active" | "Blocked" | "Deleted";

export interface AdminUser {
  id: number;
  /** "Deleted player" for a deleted account. */
  fullName: string | null;
  /** Null for a deleted account. */
  mobileNumber: string | null;
  email: string | null;
  status: AccountStatus;
  roles: string[];
  createdAtUtc: string;
  teams: number;
  /** Winner and toss answers, each counted. */
  answers: number;
}

export interface UserPage {
  users: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Dashboard {
  players: number;
  newPlayersToday: number;
  blockedPlayers: number;
  matchesToday: number;
  liveMatches: number;
  teamsCreated: number;
  predictionsMade: number;
  lastSyncAtUtc: string | null;
  lastSyncSucceeded: boolean | null;
}

const data = <T>(request: Promise<{ data: { data: T } }>) => request.then((res) => res.data.data);

export const userApi = {
  /** Newest first. Search looks in the name, mobile number and email, or an exact user id. */
  list: (search: string, page: number) =>
    data<UserPage>(apiClient.get("/api/admin/users", { params: { search: search || undefined, page } })),
  setBlocked: (id: number, blocked: boolean) =>
    data<AdminUser>(apiClient.put(`/api/admin/users/${id}/status`, { blocked })),
};

/** "Today" is this computer's day, from midnight to midnight. */
export function todayRange(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return { dayStart: start.toISOString(), dayEnd: end.toISOString() };
}

export const dashboardApi = {
  get: (now = new Date()) => data<Dashboard>(apiClient.get("/api/admin/dashboard", { params: todayRange(now) })),
};

/** Only SuperAdmin blocks and unblocks. The backend enforces the same rule. */
export function useCanManageUsers() {
  return useAuthStore((s) => s.user?.roles.includes("SuperAdmin") ?? false);
}

export const statusTone = (status: AccountStatus) =>
  status === "Active" ? "success" : status === "Blocked" ? "danger" : status === "Pending" ? "warning" : "neutral";

/** Spells out the roles the way the admin site names them. */
export const roleLabel = (role: string) => role.replace(/([a-z])([A-Z])/g, "$1 $2");
