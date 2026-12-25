# Baazigar11 Admin Panel

React + TypeScript + Vite. Login, dashboard, users, match management (all wired to the real
backend), a role view, and placeholder pages for every other module — each clearly marked as
mock/not-yet-implemented in the UI itself.

## Setup

```bash
npm install
cp .env.example .env     # point VITE_API_BASE_URL at your backend
npm run dev
```

Dev login (seeded by `database/003_seed_super_admin.sql`): `superadmin@baazigar11.dev` / `Admin@123`.

## Structure

```
src/
  theme/tokens.css          — centralized design tokens (colors, radii, spacing)
  components/ui/            — Button, Card, Input, Loader, Modal, Badge, DataTable, PlaceholderPage
  components/layout/        — Sidebar, Header, DashboardLayout
  store/authStore.ts        — zustand store (tokens + profile), persisted to localStorage
  lib/apiClient.ts          — axios instance with JWT attach + refresh-on-401 interceptor
  routes/ProtectedRoute.tsx — redirects to /login when not authenticated
  pages/                    — one file per sidebar item
```

## What's real vs. mock in Sprint 1

- **Real**: login (`/api/auth/admin-login`), `GET /api/users/me`, Match Management
  (`/api/admin/matches`: add, edit, cancel, set players, enter stats and finalize), the Dashboard
  (`/api/admin/dashboard`) and Users (`/api/admin/users`: search, paging, block and unblock; only
  SuperAdmin blocks).
- **Mock, clearly labeled in-page**: Fantasy Contests, Predictions, Rewards,
  Notifications, Reports, Settings, Audit Logs — each ships with mock data or a "Sprint 2" stub
  and says so on screen.
