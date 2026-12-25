-- Functions used by GamingBackend.Modules.Cricket.Infrastructure (Dapper).
-- A broken rule is raised with its own error code, which the API turns into a clear message:
--   GA400 = not allowed, GA404 = not found, GA409 = conflicts with existing data.

-- The server clock locks a match: nobody has to press anything when it starts.
CREATE OR REPLACE FUNCTION fn_match_status(p_status VARCHAR, p_start_time TIMESTAMPTZ)
RETURNS VARCHAR AS $$
    SELECT CASE WHEN p_status = 'upcoming' AND p_start_time <= now() THEN 'live' ELSE p_status END;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION fn_toss_lock_time(p_start_time TIMESTAMPTZ)
RETURNS TIMESTAMPTZ AS $$
    SELECT p_start_time - INTERVAL '60 minutes';
$$ LANGUAGE sql STABLE;

-- Whether the toss question has reached its lock. A later start time doesn't change that: the toss may be done already.
CREATE OR REPLACE FUNCTION fn_toss_closed(m matches)
RETURNS BOOLEAN AS $$
    SELECT m.toss_closed OR now() >= fn_toss_lock_time(m.start_time);
$$ LANGUAGE sql STABLE;

-- Whether 'winner' or 'toss' can still be answered. A question never opens again once its result is entered.
CREATE OR REPLACE FUNCTION fn_prediction_open(m matches, p_question TEXT)
RETURNS BOOLEAN AS $$
    SELECT fn_match_status(m.status, m.start_time) = 'upcoming' AND CASE p_question
        WHEN 'winner' THEN m.winner_id IS NULL AND NOT m.no_winner
        ELSE m.toss_winner_id IS NULL AND NOT m.no_toss AND NOT fn_toss_closed(m)
    END;
$$ LANGUAGE sql STABLE;

-- CREATE OR REPLACE can't take columns or parameters away, so these are made again.
-- The functions that use the view follow below.
DROP VIEW IF EXISTS vw_matches CASCADE;
DROP FUNCTION IF EXISTS sp_get_match_players(BIGINT);
DROP FUNCTION IF EXISTS sp_update_match(BIGINT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, BOOLEAN, TEXT, TEXT);

CREATE VIEW vw_matches AS
SELECT
    m.id                                        AS Id,
    m.team_a_id                                 AS TeamAId,
    a.name                                      AS TeamAName,
    a.short_name                                AS TeamAShortName,
    m.team_b_id                                 AS TeamBId,
    b.name                                      AS TeamBName,
    b.short_name                                AS TeamBShortName,
    m.format                                    AS Format,
    m.venue                                     AS Venue,
    m.start_time                                AS StartTimeUtc,
    fn_match_status(m.status, m.start_time)     AS Status,
    m.score_text                                AS ScoreSummary,
    m.toss_winner_id                            AS TossWinnerId,
    m.winner_id                                 AS WinnerId,
    m.is_final                                  AS IsFinal,
    m.updated_at                                AS UpdatedAtUtc,
    (SELECT count(*)::INT FROM match_players mp WHERE mp.match_id = m.id AND mp.team_id = m.team_a_id) AS TeamAPlayers,
    (SELECT count(*)::INT FROM match_players mp WHERE mp.match_id = m.id AND mp.team_id = m.team_b_id) AS TeamBPlayers,
    m.no_toss                                   AS NoToss,
    m.no_winner                                 AS NoWinner,
    fn_toss_closed(m)                           AS TossClosed
FROM matches m
JOIN teams a ON a.id = m.team_a_id
JOIN teams b ON b.id = m.team_b_id;

-- Only the admin site shows these counts. In a big match they are slow, so phones use vw_matches.
CREATE VIEW vw_admin_matches AS
SELECT v.*,
    (SELECT count(*)::INT FROM user_teams ut WHERE ut.match_id = v.Id) AS UserTeams,
    (SELECT count(*)::INT FROM predictions p WHERE p.match_id = v.Id) AS Predictions
FROM vw_matches v;

-- Upcoming: soonest first. Everything else: newest first. 'completed' also lists cancelled matches.
CREATE OR REPLACE FUNCTION sp_get_matches(p_status TEXT, p_limit INT)
RETURNS SETOF vw_matches AS $$
    SELECT * FROM vw_matches v
    WHERE p_status IS NULL
       OR v.Status = p_status
       OR (p_status = 'completed' AND v.Status = 'cancelled')
    ORDER BY CASE WHEN p_status = 'upcoming' THEN v.StartTimeUtc END ASC, v.StartTimeUtc DESC, v.Id DESC
    LIMIT p_limit;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION sp_get_match(p_match_id BIGINT)
RETURNS SETOF vw_matches AS $$
    SELECT * FROM vw_matches v WHERE v.Id = p_match_id;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION sp_get_matches_by_id(p_match_ids BIGINT[])
RETURNS SETOF vw_matches AS $$
    SELECT * FROM vw_matches v WHERE v.Id = ANY (p_match_ids);
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION sp_get_admin_matches(p_limit INT)
RETURNS SETOF vw_admin_matches AS $$
    SELECT * FROM vw_admin_matches v ORDER BY v.StartTimeUtc DESC, v.Id DESC LIMIT p_limit;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION sp_get_admin_match(p_match_id BIGINT)
RETURNS SETOF vw_admin_matches AS $$
    SELECT * FROM vw_admin_matches v WHERE v.Id = p_match_id;
$$ LANGUAGE sql STABLE;

-- PickedBy is how many saved teams use a player. Only the admin site needs it, and it reads every team
-- of the match, so phones ask without it.
CREATE OR REPLACE FUNCTION sp_get_match_players(p_match_id BIGINT, p_count_picks BOOLEAN)
RETURNS TABLE (
    PlayerId BIGINT, TeamId BIGINT, Name VARCHAR, Role VARCHAR, Credits NUMERIC, InPlayingXi BOOLEAN,
    Runs INT, Fours INT, Sixes INT, IsOut BOOLEAN, Wickets INT, Catches INT, Stumpings INT, RunOuts INT,
    Points NUMERIC, PickedBy INT
) AS $$
    SELECT mp.player_id, mp.team_id, p.name, mp.role, mp.credits, mp.in_playing_xi,
           mp.runs, mp.fours, mp.sixes, mp.is_out, mp.wickets, mp.catches, mp.stumpings, mp.run_outs,
           mp.points, COALESCE(picks.total, 0)
    FROM match_players mp
    JOIN players p ON p.id = mp.player_id
    JOIN matches m ON m.id = mp.match_id
    LEFT JOIN (
        SELECT utp.player_id, count(*)::INT AS total
        FROM user_teams ut
        JOIN user_team_players utp ON utp.user_team_id = ut.id
        WHERE p_count_picks AND ut.match_id = p_match_id
        GROUP BY utp.player_id
    ) picks ON picks.player_id = mp.player_id
    WHERE mp.match_id = p_match_id
    ORDER BY (mp.team_id = m.team_b_id), array_position(ARRAY['WK', 'BAT', 'AR', 'BOWL'], mp.role::TEXT),
             mp.credits DESC, p.name;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION sp_get_teams()
RETURNS TABLE (Id BIGINT, Name VARCHAR, ShortName VARCHAR) AS $$
    SELECT t.id, t.name, t.short_name FROM teams t ORDER BY t.name;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION sp_get_or_create_team(p_name TEXT, p_short_name TEXT)
RETURNS BIGINT AS $$
    INSERT INTO teams (name, short_name) VALUES (p_name, p_short_name)
    ON CONFLICT (lower(name)) DO UPDATE SET short_name = EXCLUDED.short_name
    RETURNING id;
$$ LANGUAGE sql;

-- Past start times are only accepted on purpose (replaying a match), because they lock it at once.
CREATE OR REPLACE FUNCTION sp_create_match(
    p_team_a_name TEXT, p_team_a_short TEXT, p_team_b_name TEXT, p_team_b_short TEXT,
    p_format TEXT, p_venue TEXT, p_start_time TIMESTAMPTZ, p_allow_past_start BOOLEAN
)
RETURNS BIGINT AS $$
DECLARE
    v_id BIGINT;
BEGIN
    IF p_start_time <= now() AND NOT p_allow_past_start THEN
        RAISE EXCEPTION USING ERRCODE = 'GA400',
            MESSAGE = 'The start time has already passed, so this match would be locked straight away.';
    END IF;

    INSERT INTO matches (team_a_id, team_b_id, format, venue, start_time)
    VALUES (sp_get_or_create_team(p_team_a_name, p_team_a_short),
            sp_get_or_create_team(p_team_b_name, p_team_b_short),
            p_format, p_venue, p_start_time)
    RETURNING id INTO v_id;
    RETURN v_id;
EXCEPTION
    WHEN check_violation THEN
        RAISE EXCEPTION USING ERRCODE = 'GA400', MESSAGE = 'Choose two different teams.';
    WHEN unique_violation THEN
        RAISE EXCEPTION USING ERRCODE = 'GA409', MESSAGE = 'These two teams already have a match at this time.';
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_has_stats(p match_players)
RETURNS BOOLEAN AS $$
    SELECT p.is_out OR p.runs + p.wickets + p.catches + p.stumpings + p.run_outs > 0;
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION fn_match_has_stats(p_match_id BIGINT)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (SELECT 1 FROM match_players mp WHERE mp.match_id = p_match_id AND fn_has_stats(mp));
$$ LANGUAGE sql STABLE;

-- p_status: NULL keeps the current status. 'upcoming' also restores a cancelled match.
-- p_reopen_toss: TRUE opens a closed toss question again, if the start time is late enough.
CREATE OR REPLACE FUNCTION sp_update_match(
    p_match_id BIGINT,
    p_team_a_name TEXT, p_team_a_short TEXT, p_team_b_name TEXT, p_team_b_short TEXT,
    p_format TEXT, p_venue TEXT, p_start_time TIMESTAMPTZ, p_allow_past_start BOOLEAN,
    p_score_text TEXT, p_status TEXT, p_reopen_toss BOOLEAN DEFAULT FALSE
)
RETURNS VOID AS $$
DECLARE
    m           matches%ROWTYPE;
    v_status    TEXT;
    v_team_a    BIGINT;
    v_team_b    BIGINT;
BEGIN
    SELECT * INTO m FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'GA404', MESSAGE = 'Match not found.';
    END IF;

    v_status := COALESCE(p_status, m.status);

    IF v_status = 'completed' AND m.status <> 'completed' THEN
        RAISE EXCEPTION USING ERRCODE = 'GA400', MESSAGE = 'Use Finalize to complete a match.';
    ELSIF m.status = 'completed' AND v_status <> 'completed' THEN
        RAISE EXCEPTION USING ERRCODE = 'GA400', MESSAGE = 'The status of a completed match can''t be changed.';
    ELSIF m.status = 'cancelled' AND v_status <> 'upcoming' THEN
        RAISE EXCEPTION USING ERRCODE = 'GA400', MESSAGE = 'This match is cancelled. Restore it before making changes.';
    ELSIF m.status = 'live' AND v_status = 'upcoming' AND (p_start_time <= now() OR fn_match_has_stats(m.id)) THEN
        RAISE EXCEPTION USING ERRCODE = 'GA400',
            MESSAGE = 'A live match can only go back to upcoming with a later start time, and before any stats are entered.';
    END IF;

    -- Restoring a match that already has stats must not reopen teams.
    IF m.status = 'cancelled' AND fn_match_has_stats(m.id) THEN
        v_status := 'live';
    END IF;

    IF p_start_time <> m.start_time THEN
        IF m.status = 'completed' OR fn_match_has_stats(m.id) THEN
            RAISE EXCEPTION USING ERRCODE = 'GA400',
                MESSAGE = 'The start time can''t be changed after stats are entered, because it would reopen teams during play.';
        ELSIF p_start_time <= now() AND NOT p_allow_past_start THEN
            RAISE EXCEPTION USING ERRCODE = 'GA400',
                MESSAGE = 'The start time has already passed, so this match would be locked straight away.';
        END IF;
    END IF;

    v_team_a := sp_get_or_create_team(p_team_a_name, p_team_a_short);
    v_team_b := sp_get_or_create_team(p_team_b_name, p_team_b_short);
    IF v_team_a = v_team_b THEN
        RAISE EXCEPTION USING ERRCODE = 'GA400', MESSAGE = 'Choose two different teams.';
    END IF;

    IF LEAST(v_team_a, v_team_b) <> LEAST(m.team_a_id, m.team_b_id)
       OR GREATEST(v_team_a, v_team_b) <> GREATEST(m.team_a_id, m.team_b_id) THEN
        IF EXISTS (SELECT 1 FROM user_teams WHERE match_id = m.id)
           OR EXISTS (SELECT 1 FROM predictions WHERE match_id = m.id)
           OR fn_match_has_stats(m.id) THEN
            RAISE EXCEPTION USING ERRCODE = 'GA400',
                MESSAGE = 'The teams can''t be changed any more. Cancel this match and add a new one.';
        END IF;
        DELETE FROM match_players WHERE match_id = m.id AND team_id NOT IN (v_team_a, v_team_b);
        m.toss_winner_id := NULL;
        m.winner_id := NULL;
    END IF;

    UPDATE matches SET
        team_a_id = v_team_a, team_b_id = v_team_b, format = p_format, venue = p_venue,
        start_time = p_start_time, score_text = p_score_text, status = v_status,
        toss_winner_id = m.toss_winner_id, winner_id = m.winner_id,
        toss_closed = NOT p_reopen_toss AND fn_toss_closed(m),
        updated_at = now()
    WHERE id = m.id;

    IF 'cancelled' IN (m.status, v_status) THEN
        PERFORM sp_mark_predictions(m.id);
    END IF;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION USING ERRCODE = 'GA409', MESSAGE = 'These two teams already have a match at this time.';
END;
$$ LANGUAGE plpgsql;

-- Replaces both squads with p_players: [{ playerId?, teamId, name, role, credits }].
-- Players that stay keep their stats. A player somebody has already picked can't be removed.
CREATE OR REPLACE FUNCTION sp_save_match_players(p_match_id BIGINT, p_players JSONB)
RETURNS VOID AS $$
DECLARE
    m           matches%ROWTYPE;
    r           RECORD;
    v_id        BIGINT;
    v_ids       BIGINT[] := '{}';
    v_blocked   TEXT;
BEGIN
    SELECT * INTO m FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'GA404', MESSAGE = 'Match not found.';
    ELSIF m.status = 'cancelled' THEN
        RAISE EXCEPTION USING ERRCODE = 'GA400', MESSAGE = 'This match is cancelled. Restore it before making changes.';
    END IF;

    FOR r IN
        SELECT * FROM jsonb_to_recordset(p_players)
            AS x("playerId" BIGINT, "teamId" BIGINT, name TEXT, role TEXT, credits NUMERIC)
    LOOP
        IF r."teamId" NOT IN (m.team_a_id, m.team_b_id) THEN
            RAISE EXCEPTION USING ERRCODE = 'GA400', MESSAGE = format('%s is not in one of this match''s teams.', r.name);
        END IF;

        BEGIN
            IF r."playerId" IS NOT NULL THEN
                UPDATE players SET name = r.name, role = r.role
                WHERE id = r."playerId"
                  AND EXISTS (SELECT 1 FROM match_players mp
                              WHERE mp.match_id = m.id AND mp.player_id = r."playerId" AND mp.team_id = r."teamId")
                RETURNING id INTO v_id;
                IF v_id IS NULL THEN
                    RAISE EXCEPTION USING ERRCODE = 'GA409',
                        MESSAGE = format('%s is no longer in this match. Reload the page and try again.', r.name);
                END IF;
            ELSE
                INSERT INTO players (name, team_id, role) VALUES (r.name, r."teamId", r.role)
                ON CONFLICT (team_id, lower(name)) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role
                RETURNING id INTO v_id;
            END IF;
        EXCEPTION WHEN unique_violation THEN
            RAISE EXCEPTION USING ERRCODE = 'GA409',
                MESSAGE = format('%s already exists in this team. Remove this row and add them as a new player.', r.name);
        END;

        IF v_id = ANY (v_ids) THEN
            RAISE EXCEPTION USING ERRCODE = 'GA400', MESSAGE = format('%s is listed twice.', r.name);
        END IF;
        v_ids := v_ids || v_id;

        INSERT INTO match_players (match_id, player_id, team_id, role, credits)
        VALUES (m.id, v_id, r."teamId", r.role, r.credits)
        ON CONFLICT (match_id, player_id) DO UPDATE
            SET team_id = EXCLUDED.team_id, role = EXCLUDED.role, credits = EXCLUDED.credits;
        v_id := NULL;
    END LOOP;

    SELECT string_agg(format('%s (in %s saved %s)', q.name, q.picks, CASE WHEN q.picks = 1 THEN 'team' ELSE 'teams' END), ', ')
    INTO v_blocked
    FROM (
        SELECT p.name, count(*) AS picks
        FROM match_players mp
        JOIN players p ON p.id = mp.player_id
        JOIN user_teams ut ON ut.match_id = mp.match_id
        JOIN user_team_players utp ON utp.user_team_id = ut.id AND utp.player_id = mp.player_id
        WHERE mp.match_id = m.id AND NOT mp.player_id = ANY (v_ids)
        GROUP BY p.name ORDER BY p.name
    ) q;
    IF v_blocked IS NOT NULL THEN
        RAISE EXCEPTION USING ERRCODE = 'GA409', MESSAGE = 'These players can''t be removed: ' || v_blocked || '.';
    END IF;

    SELECT string_agg(p.name, ', ' ORDER BY p.name) INTO v_blocked
    FROM match_players mp JOIN players p ON p.id = mp.player_id
    WHERE mp.match_id = m.id AND NOT mp.player_id = ANY (v_ids) AND fn_has_stats(mp);
    IF v_blocked IS NOT NULL THEN
        RAISE EXCEPTION USING ERRCODE = 'GA409', MESSAGE = 'These players have stats and can''t be removed: ' || v_blocked || '.';
    END IF;

    DELETE FROM match_players WHERE match_id = m.id AND NOT player_id = ANY (v_ids);
    -- A changed role can change points, for example being out for 0.
    UPDATE matches SET updated_at = now(), is_final = is_final AND NOT sp_recalculate_match(m.id) WHERE id = m.id;
END;
$$ LANGUAGE plpgsql;
