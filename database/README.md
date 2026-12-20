# Baazigar11 — Database Setup

## Docker (recommended)

From the repo root:

```bash
docker compose up -d
```

This starts a `postgres:17-alpine` container (`baazigar11-postgres`, host port `5433`) with this
folder mounted at `/docker-entrypoint-initdb.d`, so Postgres runs all four scripts below **automatically,
in order, on first boot** — nothing else to do. It also starts a `redis:7-alpine` container
(`baazigar11-redis`, host port `6380`) for the backend's cache/OTP storage. See `../docker-compose.yml`.

To re-run against a clean database (e.g. after changing a script), drop the volume and recreate:

```bash
docker compose down -v
docker compose up -d
```

To connect manually: `docker exec -it baazigar11-postgres psql -U postgres -d baazigar11_dev`.

## Manual setup (without Docker)

Run these scripts in order against an empty PostgreSQL 14+ database:

```bash
createdb baazigar11_dev
psql -d baazigar11_dev -f 001_schema.sql
psql -d baazigar11_dev -f 002_seed_roles.sql
psql -d baazigar11_dev -f 003_seed_super_admin.sql
psql -d baazigar11_dev -f 004_stored_procedures.sql
```

## Script reference

- `001_schema.sql` — tables: `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `refresh_tokens`.
- `002_seed_roles.sql` — seeds the four fixed roles: SuperAdmin, GameManager, SupportExecutive, Player.
- `003_seed_super_admin.sql` — seeds one admin login for the admin panel (`superadmin@baazigar11.dev` / `Admin@123`). **Change this password before sharing the environment.**
- `004_stored_procedures.sql` — PL/pgSQL functions used by `GamingBackend.Modules.Identity.Infrastructure` (Dapper calls these via `SELECT * FROM fn_name(...)`; no ad-hoc SQL is issued from C#).

Point `gaming-backend/src/Api/GamingBackend.Api/appsettings.Development.json`'s `ConnectionStrings:Postgres`
at this database — already defaults to the Docker container (port `5433`, `postgres`/`postgres`).
