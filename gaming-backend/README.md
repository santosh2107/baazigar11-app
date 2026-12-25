# Baazigar11 Gaming Backend

ASP.NET Core Web API (.NET 8 — see note below) built as a modular monolith with Clean Architecture.
Sprint 1 scope: authentication, roles, and a provider-independent cricket data integration layer
backed by a mock provider.

## Why .NET 8, not .NET 10

The task asked for .NET 10 LTS, but this machine only has the .NET 8 SDK installed
(`dotnet --list-sdks` → `8.0.423`). Rather than block Sprint 1 on an SDK install, everything here
targets `net8.0`. Retargeting to `net10.0` later is a `TargetFramework` edit plus re-pinning the
few NuGet packages that were deliberately held to 8.x-compatible versions (see below) — no
architectural changes needed.

## Project layout

```
gaming-backend/
  src/
    Api/GamingBackend.Api/                         — host: controllers, Program.cs, Swagger, middleware wiring
    Shared/GamingBackend.Shared.Common/              — ApiResponse<T>, exceptions, RoleNames constants
    Shared/GamingBackend.Shared.Infrastructure/      — PostgreSQL connection factory, Redis cache, exception middleware
    Modules/Identity/*.Domain                        — User, Role, RefreshToken entities
    Modules/Identity/*.Application                   — DTOs, service interfaces, AuthService, profile and user admin services
    Modules/Identity/*.Infrastructure                — Dapper repositories, JWT, dev OTP provider, background cleanup, the check that an account may still be used
    Modules/Cricket/*.Application                    — DTOs, services for matches, teams, results, predictions, My Games and the dashboard, FantasyTeamRules, ICricketDataProvider (mock)
    Modules/Cricket/*.Infrastructure                 — Dapper repositories
  tests/GamingBackend.Identity.Tests/                — xUnit + Moq tests covering the full auth flow, profile and user admin
  tests/GamingBackend.Cricket.Tests/                 — match, squad, fantasy team, result, prediction and dashboard tests
```

## Local setup

1. **Database + Redis** — from the repo root, run `docker compose up -d`. This starts PostgreSQL 17
   (host port `5433`) and Redis 7 (host port `6380`) in containers, and auto-runs the scripts
   in `../database/` on first boot. See `../docker-compose.yml` and `../database/README.md`.
2. **Config** — `appsettings.Development.json` already points at the Docker containers
   (`ConnectionStrings:Postgres` on port 5433, `ConnectionStrings:Redis` on port 6380) with the
   default dev credentials (`postgres` / `postgres`) — no changes needed for local dev. For
   anything other than the Docker setup, copy values from `appsettings.Example.json` instead.
3. Run:
   ```bash
   dotnet build
   dotnet run --project src/Api/GamingBackend.Api
   ```
   Swagger UI: `https://localhost:<port>/swagger`.
4. Tests:
   ```bash
   dotnet test
   ```

## Auth flow (Sprint 1)

Players use a single mobile-number + OTP flow (no password):

1. `POST /api/auth/request-otp { mobileNumber }` → generates an OTP, stores it in Redis for 5
   minutes, and logs it (dev provider). The response includes `devOtp` **only** so Sprint 1 can be
   tested without a real SMS gateway — remove that field once a real `IOtpService` implementation
   is wired in.
2. `POST /api/auth/verify-otp { mobileNumber, otp, fullName? }` → creates the account on first
   verification (assigns the `Player` role), or logs an existing one in. Returns access + refresh
   tokens.
3. `POST /api/auth/refresh-token { refreshToken }` → rotates tokens.
4. `POST /api/auth/logout { refreshToken }` → revokes the refresh token.

Every request also checks that the account may still be used. A blocked or deleted account is
refused at once (401), and can't renew its login. Each server remembers an allowed account for
30 seconds, and forgets it at once when it blocks or deletes that account.

Admin panel staff (SuperAdmin / GameManager / SupportExecutive) use
`POST /api/auth/admin-login { email, password }` instead — seeded via
`database/003_seed_super_admin.sql`.

## Known follow-ups (not blockers, but real)

- Several transitive NuGet packages resolved to `11.0.x` (targeting a future TFM) and only build on
  net8.0 via their `netstandard2.0` fallback — you'll see `TargetFramework` warnings during build.
  They don't affect correctness today; pin them explicitly once you're ready to standardize.
- Matches come from PostgreSQL. `ICricketDataProvider` is still the mock and isn't used yet — swap in an EntitySport/Roanuz
  implementation before any gaming module ships for real.
- `IOtpService`'s dev provider returns the OTP in the API response — replace with a real SMS
  gateway and drop that field before any non-dev deployment.
