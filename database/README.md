# Baazigar11 — Database Setup

## Docker (recommended)

From the repo root:

```bash
docker compose up -d
```

This starts a `postgres:17-alpine` container (`baazigar11-postgres`, host port `5433`) with this
folder mounted at `/docker-entrypoint-initdb.d`, so Postgres runs all the scripts below **automatically,
in order, on first boot** — nothing else to do. It also starts a `redis:7-alpine` container
(`baazigar11-redis`, host port `6380`) for the backend's cache/OTP storage. See `../docker-compose.yml`.

To re-run against a clean database (e.g. after changing a script), drop the volume and recreate:

```bash
docker compose down -v
docker compose up -d
```

To add new scripts to a database that already exists, without losing its data, run them by hand:

```bash
docker exec -i baazigar11-postgres psql -U postgres -d baazigar11_dev < database/005_game_tables.sql
docker exec -i baazigar11-postgres psql -U postgres -d baazigar11_dev < database/006_match_functions.sql
docker exec -i baazigar11-postgres psql -U postgres -d baazigar11_dev < database/007_user_team_functions.sql
docker exec -i baazigar11-postgres psql -U postgres -d baazigar11_dev < database/008_points_functions.sql
docker exec -i baazigar11-postgres psql -U postgres -d baazigar11_dev < database/009_prediction_functions.sql
docker exec -i baazigar11-postgres psql -U postgres -d baazigar11_dev < database/010_user_functions.sql
```

When any of `006` to `010` changes, run them all again, in order. They only create functions and views (and `010` adds one
column if it is missing), so repeating them is safe and no data is lost.

If an older version of `005_game_tables.sql` was already run, don't run it again. Add the columns that are missing, then run
`006` to `010`:

```sql
-- Came with 008
ALTER TABLE matches
  ADD COLUMN no_toss BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN no_winner BOOLEAN NOT NULL DEFAULT FALSE,
  ADD CONSTRAINT ck_matches_no_toss CHECK (NOT no_toss OR toss_winner_id IS NULL),
  ADD CONSTRAINT ck_matches_no_winner CHECK (NOT no_winner OR winner_id IS NULL);
-- Came with 009
ALTER TABLE matches ADD COLUMN toss_closed BOOLEAN NOT NULL DEFAULT FALSE;
```

`tests/points_test.sql` checks the scoring rules against a worked example, and `tests/predictions_test.sql` checks when the
questions close, how answers are marked, the overall leaderboard and My Games. `tests/users_test.sql` checks blocking,
unblocking, deleting an account, editing the name and the user list. All three roll everything back, so they are safe to
run on any local database, and they never run automatically.

Sample matches for local testing are in `sample/sample_matches.sql`. They never load automatically; run the file the same way.

To connect manually: `docker exec -it baazigar11-postgres psql -U postgres -d baazigar11_dev`.

## Manual setup (without Docker)

Run these scripts in order against an empty PostgreSQL 14+ database:

```bash
createdb baazigar11_dev
psql -d baazigar11_dev -f 001_schema.sql
psql -d baazigar11_dev -f 002_seed_roles.sql
psql -d baazigar11_dev -f 003_seed_super_admin.sql
psql -d baazigar11_dev -f 004_stored_procedures.sql
psql -d baazigar11_dev -f 005_game_tables.sql
psql -d baazigar11_dev -f 006_match_functions.sql
psql -d baazigar11_dev -f 007_user_team_functions.sql
psql -d baazigar11_dev -f 008_points_functions.sql
psql -d baazigar11_dev -f 009_prediction_functions.sql
psql -d baazigar11_dev -f 010_user_functions.sql
```

## Script reference

- `001_schema.sql` — tables: `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `refresh_tokens`.
- `002_seed_roles.sql` — seeds the four fixed roles: SuperAdmin, GameManager, SupportExecutive, Player.
- `003_seed_super_admin.sql` — seeds one admin login for the admin panel (`superadmin@baazigar11.dev` / `Admin@123`). **Change this password before sharing the environment.**
- `004_stored_procedures.sql` — PL/pgSQL functions used by `GamingBackend.Modules.Identity.Infrastructure` (Dapper calls these via `SELECT * FROM fn_name(...)`; no ad-hoc SQL is issued from C#).
- `005_game_tables.sql` — tables: `teams`, `players`, `matches`, `match_players`, `user_teams`, `user_team_players`, `predictions`, `sync_logs`.
- `006_match_functions.sql` — match and squad functions used by `GamingBackend.Modules.Cricket.Infrastructure`, and when each prediction question closes. Broken rules are raised as `GA400`, `GA404` or `GA409`, which the API returns as a clear message.
- `007_user_team_functions.sql` — reads and saves a user's fantasy team, and refuses a save once the match has started.
- `008_points_functions.sql` — saves player stats, toss and winner, works out all points from the stats, finalizes a match, and ranks its users.
- `009_prediction_functions.sql` — reads, saves and marks the answers to the two questions of a match, ranks users over all matches, and lists a user's games.
- `010_user_functions.sql` — adds `users.deleted_at`, and the functions to list, block, unblock and delete users, edit a name, add up a player's points and count the dashboard numbers. A deleted account keeps its teams and answers as "Deleted player".

Point `gaming-backend/src/Api/GamingBackend.Api/appsettings.Development.json`'s `ConnectionStrings:Postgres`
at this database — already defaults to the Docker container (port `5433`, `postgres`/`postgres`).
