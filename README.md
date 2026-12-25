# Baazigar11

A free-to-play cricket gaming platform: **Fantasy Cricket** + **Match Prediction**. No real-money
wagering, deposits, withdrawals, or cash rewards anywhere in this codebase — only non-redeemable
virtual points.

## Applications

| App              | Stack                                         | Status (Sprint 1)                          |
|------------------|------------------------------------------------|---------------------------------------------|
| `gaming-backend` | ASP.NET Core Web API (.NET 8*), Clean Architecture modular monolith, Dapper + PostgreSQL, Redis, JWT, SignalR | Auth, roles, matches, squads, fantasy teams, points, predictions, My Games and leaderboards — 74/74 tests pass |
| `gaming-mobile`  | React Native + TypeScript                     | Splash, OTP auth, Home (live match data), fantasy team, predictions, My Games/Rewards/Leaderboard/Profile tabs — type-checks clean, Jest passes |
| `gaming-admin`   | React + TypeScript + Vite                     | Login, dashboard, user/role views, match management with stats and results (real data), placeholder pages for later modules — builds clean |
| `database`       | PostgreSQL 14+ schema + PL/pgSQL functions     | Schema, role seed, super-admin seed, all functions the backend calls |

\* The brief asked for .NET 10 LTS; only the .NET 8 SDK is installed on this machine. See
`gaming-backend/README.md` for why that's a one-line `TargetFramework` change later, not an
architecture change now.

## Quick start

1. **Database + Redis**: `docker compose up -d` (from this folder). This starts PostgreSQL 17 and
   Redis 7 in containers and auto-runs the scripts in `database/` on first boot — no manual
   install needed. See `docker-compose.yml` and `database/README.md`.
2. **Backend**: `gaming-backend/README.md` — points at the Docker containers by default, then
   `dotnet run`.
3. **Admin panel**: `gaming-admin/README.md` — `npm install && npm run dev`.
4. **Mobile app**: `gaming-mobile/README.md` — `npm install`, point `src/api/client.ts` at your
   backend, then `npm run android`.

## Roles

`SuperAdmin`, `GameManager`, `SupportExecutive` (admin panel staff, password login) and `Player`
(mobile app, mobile-number + OTP login, assigned automatically on first verification).

## What's real vs. mock, platform-wide

Real in Sprint 1: registration/login/OTP/JWT/refresh/logout, role-based access, user profile,
matches and squads (stored in PostgreSQL and entered in the admin panel until a cricket API is
chosen), the admin Match Management screens, the mobile Home and Match Details screens,
creating, editing and viewing a fantasy team, player stats and points, match leaderboards,
predicting the match and toss winner with an overall leaderboard, My Games, the profile (edit name, total
points, support links, draft terms and privacy, delete account), and the admin Users and Dashboard pages,
with block and unblock.

Mock/placeholder, each labeled in its own file or on-screen: fantasy contests, the admin Predictions
page, rewards/virtual points, notifications, reports, audit logs, settings. The terms and privacy text and the
support email and WhatsApp number are drafts until the client gives the final ones.
