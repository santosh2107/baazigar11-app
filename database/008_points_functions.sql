-- Player points, team totals, Finalize and the leaderboard.
-- Points are always worked out again from the stats, never added on top, so repeating it changes nothing.
-- Checked by database/tests/points_test.sql.

CREATE OR REPLACE FUNCTION fn_player_points(p match_players)
RETURNS NUMERIC AS $$
    SELECT CASE WHEN p.in_playing_xi IS NOT TRUE THEN 0 ELSE
        p.runs
        + p.fours * 4
        + p.sixes * 6
        + p.wickets * 25
        + p.catches * 8
        + p.stumpings * 12
        + p.run_outs * 12
        - CASE WHEN p.is_out AND p.runs = 0 AND p.role <> 'BOWL' THEN 2 ELSE 0 END
    END;
$$ LANGUAGE sql IMMUTABLE;

-- Returns TRUE if any player's points changed.
CREATE OR REPLACE FUNCTION sp_recalculate_match(p_match_id BIGINT)
RETURNS BOOLEAN AS $$
DECLARE
    v_changed INT;
BEGIN
    UPDATE match_players mp SET points = fn_player_points(mp)
    WHERE mp.match_id = p_match_id AND mp.points <> fn_player_points(mp);
    GET DIAGNOSTICS v_changed = ROW_COUNT;

    UPDATE user_teams ut SET total_points = t.total
    FROM (
        SELECT ut2.id, sum(mp.points * CASE utp.player_id WHEN ut2.captain_id THEN 2 WHEN ut2.vice_captain_id THEN 1.5 ELSE 1 END) AS total
        FROM user_teams ut2
        JOIN user_team_players utp ON utp.user_team_id = ut2.id
        JOIN match_players mp ON mp.match_id = ut2.match_id AND mp.player_id = utp.player_id
        WHERE ut2.match_id = p_match_id
        GROUP BY ut2.id
    ) t
    WHERE ut.id = t.id AND ut.total_points <> t.total;

    RETURN v_changed > 0;
END;
$$ LANGUAGE plpgsql;

-- Locks the match and refuses if stats and results can't be entered now.
CREATE OR REPLACE FUNCTION fn_lock_match_for_result(p_match_id BIGINT)
RETURNS matches AS $$
DECLARE
    m matches%ROWTYPE;
BEGIN
    SELECT * INTO m FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'GA404', MESSAGE = 'Match not found.';
    ELSIF m.status = 'cancelled' THEN
        RAISE EXCEPTION USING ERRCODE = 'GA400', MESSAGE = 'This match is cancelled. Restore it before making changes.';
    ELSIF fn_match_status(m.status, m.start_time) = 'upcoming' THEN
        RAISE EXCEPTION USING ERRCODE = 'GA400', MESSAGE = 'This match hasn''t started yet.';
    END IF;
    RETURN m;
END;
$$ LANGUAGE plpgsql;

-- p_stats: [{ playerId, played, runs, fours, sixes, isOut, wickets, catches, stumpings, runOuts }].
-- Every save makes the match "not final" until Finalize is pressed again.
CREATE OR REPLACE FUNCTION sp_save_match_result(
    p_match_id BIGINT, p_stats JSONB,
    p_toss_winner_id BIGINT, p_no_toss BOOLEAN, p_winner_id BIGINT, p_no_winner BOOLEAN
)
RETURNS VOID AS $$
DECLARE
    m           matches%ROWTYPE;
    v_updated   INT;
BEGIN
    m := fn_lock_match_for_result(p_match_id);

    UPDATE match_players mp SET
        in_playing_xi = s.played, runs = s.runs, fours = s.fours, sixes = s.sixes, is_out = s."isOut",
        wickets = s.wickets, catches = s.catches, stumpings = s.stumpings, run_outs = s."runOuts"
    FROM jsonb_to_recordset(p_stats) AS s(
        "playerId" BIGINT, played BOOLEAN, runs INT, fours INT, sixes INT, "isOut" BOOLEAN,
        wickets INT, catches INT, stumpings INT, "runOuts" INT)
    WHERE mp.match_id = p_match_id AND mp.player_id = s."playerId";
    GET DIAGNOSTICS v_updated = ROW_COUNT;
    IF v_updated <> jsonb_array_length(p_stats) THEN
        RAISE EXCEPTION USING ERRCODE = 'GA409', MESSAGE = 'The players of this match just changed. Reload the page and try again.';
    END IF;

    UPDATE matches SET
        status = CASE WHEN status = 'upcoming' THEN 'live' ELSE status END,
        toss_winner_id = p_toss_winner_id, no_toss = p_no_toss,
        winner_id = p_winner_id, no_winner = p_no_winner,
        is_final = FALSE, updated_at = now()
    WHERE id = p_match_id;

    -- Changing the toss or winner takes the points for it back until Finalize is pressed again.
    UPDATE predictions SET status = 'pending', points = 0
    WHERE match_id = p_match_id AND status <> 'pending' AND CASE question
        WHEN 'winner' THEN (m.winner_id, m.no_winner) IS DISTINCT FROM (p_winner_id, p_no_winner)
        ELSE (m.toss_winner_id, m.no_toss) IS DISTINCT FROM (p_toss_winner_id, p_no_toss)
    END;

    PERFORM sp_recalculate_match(p_match_id);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sp_finalize_match(p_match_id BIGINT)
RETURNS VOID AS $$
DECLARE
    m matches%ROWTYPE;
BEGIN
    m := fn_lock_match_for_result(p_match_id);

    IF m.toss_winner_id IS NULL AND NOT m.no_toss THEN
        RAISE EXCEPTION USING ERRCODE = 'GA400', MESSAGE = 'Enter who won the toss, or choose "No toss".';
    ELSIF m.winner_id IS NULL AND NOT m.no_winner THEN
        RAISE EXCEPTION USING ERRCODE = 'GA400', MESSAGE = 'Enter who won the match, or choose "No winner".';
    ELSIF NOT fn_match_has_stats(p_match_id) THEN
        RAISE EXCEPTION USING ERRCODE = 'GA400', MESSAGE = 'Enter the player stats first. If the match was not played, cancel it.';
    END IF;

    PERFORM sp_recalculate_match(p_match_id);
    UPDATE matches SET status = 'completed', is_final = TRUE, updated_at = now()
    WHERE id = p_match_id AND NOT is_final;
    PERFORM sp_mark_predictions(p_match_id);
END;
$$ LANGUAGE plpgsql;

-- The name other users see. Never the mobile number. A deleted account (status 3) keeps its place as "Deleted player".
CREATE OR REPLACE FUNCTION fn_player_name(u users)
RETURNS TEXT AS $$
    SELECT CASE WHEN u.status = 3 THEN 'Deleted player' ELSE COALESCE(NULLIF(trim(u.full_name), ''), 'Player ' || u.id) END;
$$ LANGUAGE sql IMMUTABLE;

-- The top teams, plus the user's own if it is lower. Equal points share a rank: 1, 1, 3.
-- Blocked users (status 2) are left out.
-- Only the teams that are shown get a rank, so a match with very many teams stays fast.
CREATE OR REPLACE FUNCTION sp_get_leaderboard(p_match_id BIGINT, p_user_id BIGINT, p_limit INT)
RETURNS TABLE (Rank INT, Name TEXT, Points NUMERIC, IsMe BOOLEAN, Joined INT) AS $$
    WITH entries AS NOT MATERIALIZED (
        SELECT ut.id, ut.user_id, ut.total_points
        FROM user_teams ut
        WHERE ut.match_id = p_match_id
          AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id = ut.user_id AND u.status = 2)
    ),
    top AS (
        SELECT * FROM entries ORDER BY total_points DESC, id LIMIT p_limit
    ),
    shown AS (
        SELECT top.*, (rank() OVER (ORDER BY total_points DESC))::INT AS rank FROM top
        UNION ALL
        SELECT me.*, 1 + (SELECT count(*)::INT FROM entries e WHERE e.total_points > me.total_points)
        FROM entries me
        WHERE me.user_id = p_user_id AND me.id NOT IN (SELECT id FROM top)
    )
    SELECT s.rank, fn_player_name(u), s.total_points, u.id = p_user_id,
           (SELECT count(*)::INT FROM entries)
    FROM shown s
    JOIN users u ON u.id = s.user_id
    ORDER BY s.total_points DESC, s.id;
$$ LANGUAGE sql STABLE;
