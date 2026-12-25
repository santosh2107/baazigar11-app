-- Users and profile: block and unblock, the admin user list, name changes, deleting an account,
-- a player's total points, and the admin dashboard. Safe to run again: it only adds a column if it is
-- missing, and creates functions.
--
-- users.status: 0 = waiting for verification, 1 = active, 2 = blocked, 3 = deleted.

ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL;

-- Read on every request with a login, so a blocked or deleted user is refused at once.
CREATE OR REPLACE FUNCTION sp_get_user_status(p_user_id BIGINT)
RETURNS SMALLINT AS $$
    SELECT status FROM users WHERE id = p_user_id;
$$ LANGUAGE sql STABLE;

-- Newest first. The search matches part of the name, mobile number or email, or the exact user id.
-- Give p_user_id to read one user.
CREATE OR REPLACE FUNCTION sp_list_users(p_search TEXT, p_user_id BIGINT, p_offset INT, p_limit INT)
RETURNS TABLE (
    Id BIGINT, FullName TEXT, MobileNumber TEXT, Email TEXT, Status SMALLINT, Roles TEXT[],
    CreatedAt TIMESTAMPTZ, Teams INT, Answers INT, Total INT
) AS $$
    WITH found AS (
        SELECT u.*
        FROM users u
        WHERE (p_user_id IS NULL OR u.id = p_user_id)
          AND (p_search IS NULL
           OR position(lower(p_search) IN lower(coalesce(u.full_name, ''))) > 0
           OR position(p_search IN u.mobile_number) > 0
           OR position(lower(p_search) IN lower(coalesce(u.email, ''))) > 0
           OR u.id::TEXT = p_search)
    ),
    page AS (
        SELECT f.*, (count(*) OVER ())::INT AS total FROM found f ORDER BY f.id DESC OFFSET p_offset LIMIT p_limit
    )
    SELECT p.id,
           CASE WHEN p.status = 3 THEN 'Deleted player' ELSE p.full_name END,
           CASE WHEN p.status = 3 THEN NULL ELSE p.mobile_number END,
           p.email, p.status,
           ARRAY(SELECT r.name FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = p.id ORDER BY r.id)::TEXT[],
           p.created_at,
           (SELECT count(*)::INT FROM user_teams ut WHERE ut.user_id = p.id),
           (SELECT count(*)::INT FROM predictions pr WHERE pr.user_id = p.id),
           p.total
    FROM page p
    ORDER BY p.id DESC;
$$ LANGUAGE sql STABLE;

-- Blocks or unblocks a user. A blocked user is logged out everywhere.
-- Nobody can block themselves, and the last active SuperAdmin can't be blocked.
CREATE OR REPLACE FUNCTION sp_set_user_blocked(p_admin_id BIGINT, p_user_id BIGINT, p_blocked BOOLEAN)
RETURNS VOID AS $$
DECLARE
    v_status SMALLINT;
BEGIN
    -- One change at a time, so two SuperAdmins can't block each other at the same moment.
    PERFORM 1 FROM roles WHERE name = 'SuperAdmin' FOR UPDATE;

    SELECT status INTO v_status FROM users WHERE id = p_user_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User not found.' USING ERRCODE = 'GA404';
    ELSIF v_status = 3 THEN
        RAISE EXCEPTION 'This account was deleted, so it can''t be changed.' USING ERRCODE = 'GA409';
    END IF;

    IF p_blocked THEN
        IF p_user_id = p_admin_id THEN
            RAISE EXCEPTION 'You can''t block your own account.' USING ERRCODE = 'GA409';
        END IF;
        IF EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
                   WHERE ur.user_id = p_user_id AND r.name = 'SuperAdmin')
           AND NOT EXISTS (SELECT 1 FROM users u
                           JOIN user_roles ur ON ur.user_id = u.id
                           JOIN roles r ON r.id = ur.role_id AND r.name = 'SuperAdmin'
                           WHERE u.id <> p_user_id AND u.status = 1) THEN
            RAISE EXCEPTION 'This is the only active SuperAdmin, so it can''t be blocked.' USING ERRCODE = 'GA409';
        END IF;
        UPDATE users SET status = 2, updated_at = now() WHERE id = p_user_id AND status <> 2;
        UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = p_user_id AND revoked_at IS NULL;
    ELSE
        UPDATE users SET status = 1, updated_at = now() WHERE id = p_user_id AND status = 2;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sp_update_user_name(p_user_id BIGINT, p_full_name VARCHAR)
RETURNS VOID AS $$
    UPDATE users SET full_name = p_full_name, updated_at = now() WHERE id = p_user_id AND status <> 3;
$$ LANGUAGE sql;

-- Removes the name, mobile number and email, and logs the user out everywhere. Their teams and answers
-- stay, shown as "Deleted player", so other users' past ranks don't change. The same mobile number can
-- register again later as a new, empty account.
CREATE OR REPLACE FUNCTION sp_delete_user(p_user_id BIGINT)
RETURNS VOID AS $$
BEGIN
    UPDATE users
    SET mobile_number = 'del-' || id, email = NULL, full_name = NULL, password_hash = NULL,
        status = 3, deleted_at = now(), updated_at = now()
    WHERE id = p_user_id AND status <> 3;
    DELETE FROM refresh_tokens WHERE user_id = p_user_id;
    DELETE FROM user_roles WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- Points that can no longer change: fantasy points of finalized matches, and marked predictions.
CREATE OR REPLACE FUNCTION sp_get_my_points(p_user_id BIGINT)
RETURNS TABLE (FantasyPoints NUMERIC, PredictionPoints INT) AS $$
    SELECT
        (SELECT coalesce(sum(ut.total_points), 0)
         FROM user_teams ut JOIN matches m ON m.id = ut.match_id
         WHERE ut.user_id = p_user_id AND m.is_final AND m.status = 'completed'),
        (SELECT coalesce(sum(p.points), 0)::INT FROM predictions p WHERE p.user_id = p_user_id);
$$ LANGUAGE sql STABLE;

-- The admin dashboard. "Today" is the admin's own day, given as a start and end time.
CREATE OR REPLACE FUNCTION sp_get_dashboard(p_day_start TIMESTAMPTZ, p_day_end TIMESTAMPTZ)
RETURNS TABLE (
    Players INT, NewPlayersToday INT, BlockedPlayers INT, MatchesToday INT, LiveMatches INT,
    TeamsCreated INT, PredictionsMade INT, LastSyncAtUtc TIMESTAMPTZ, LastSyncSucceeded BOOLEAN
) AS $$
    WITH players AS (
        SELECT u.status, u.created_at
        FROM users u
        WHERE u.status <> 3
          AND EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
                      WHERE ur.user_id = u.id AND r.name = 'Player')
    ),
    last_sync AS (SELECT run_at, success FROM sync_logs ORDER BY run_at DESC LIMIT 1)
    SELECT
        (SELECT count(*)::INT FROM players),
        (SELECT count(*)::INT FROM players WHERE created_at >= p_day_start AND created_at < p_day_end),
        (SELECT count(*)::INT FROM players WHERE status = 2),
        (SELECT count(*)::INT FROM matches
         WHERE start_time >= p_day_start AND start_time < p_day_end AND status <> 'cancelled'),
        (SELECT count(*)::INT FROM matches WHERE fn_match_status(status, start_time) = 'live'),
        (SELECT count(*)::INT FROM user_teams),
        (SELECT count(*)::INT FROM predictions),
        (SELECT run_at FROM last_sync),
        (SELECT success FROM last_sync);
$$ LANGUAGE sql STABLE;
