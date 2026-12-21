-- Checks scoring, team totals, Finalize and ranks against the agreed worked example.
-- Changes nothing: everything is rolled back. Stops with an error if a result is wrong.
--   docker exec -i baazigar11-postgres psql -U postgres -d baazigar11_dev -v ON_ERROR_STOP=1 < database/tests/points_test.sql

BEGIN;
DO $$
DECLARE
    v_match     BIGINT;
    v_a         BIGINT;
    v_b         BIGINT;
    ids         BIGINT[];
    v_users     BIGINT[];
    v_team      BIGINT;
    v_stats     JSONB;
    v_got       TEXT;
    v_first     TEXT;
BEGIN
    v_match := sp_create_match('Points Test A', 'PTA', 'Points Test B', 'PTB', 'T20', 'Nowhere', now() - INTERVAL '1 hour', TRUE);
    SELECT team_a_id, team_b_id INTO v_a, v_b FROM matches WHERE id = v_match;
    PERFORM sp_save_match_players(v_match, (
        SELECT jsonb_agg(jsonb_build_object('teamId', CASE WHEN n <= 6 THEN v_a ELSE v_b END, 'name', 'P' || n, 'role', role, 'credits', 9) ORDER BY n)
        FROM unnest(ARRAY['BAT', 'WK', 'AR', 'BOWL', 'BAT', 'AR', 'BAT', 'BOWL', 'BOWL', 'BOWL', 'BOWL', 'BAT']) WITH ORDINALITY AS r(role, n)));
    SELECT array_agg(p.id ORDER BY substr(p.name, 2)::INT) INTO ids
    FROM match_players mp JOIN players p ON p.id = mp.player_id WHERE mp.match_id = v_match;

    WITH u AS (INSERT INTO users (mobile_number, full_name, status)
               SELECT '70000000' || n, CASE n WHEN 1 THEN 'First' WHEN 2 THEN ' ' ELSE 'Third' END, 1 FROM generate_series(1, 3) n RETURNING id)
    SELECT array_agg(id ORDER BY id) INTO v_users FROM u;

    -- Two identical teams, and a third with P12 instead of P4 and other captains.
    FOR i IN 1..3 LOOP
        INSERT INTO user_teams (user_id, match_id, captain_id, vice_captain_id)
        VALUES (v_users[i], v_match, ids[CASE WHEN i = 3 THEN 5 ELSE 1 END], ids[CASE WHEN i = 3 THEN 8 ELSE 2 END]) RETURNING id INTO v_team;
        INSERT INTO user_team_players SELECT v_team, unnest(CASE WHEN i = 3 THEN ids[1:3] || ids[5:12] ELSE ids[1:11] END);
    END LOOP;

    -- The admin site sees how many teams use each player. Phones don't, because counting is slow in a big match.
    SELECT string_agg(PickedBy::TEXT, ',' ORDER BY array_position(ids, PlayerId)) INTO v_got FROM sp_get_match_players(v_match, TRUE);
    ASSERT v_got = '3,3,3,2,3,3,3,3,3,3,3,1', 'picks: ' || v_got;
    ASSERT (SELECT sum(PickedBy) = 0 FROM sp_get_match_players(v_match, FALSE)), 'phones must not count picks';
    ASSERT (SELECT UserTeams = 3 AND Predictions = 0 FROM sp_get_admin_match(v_match)), 'admin counts';

    -- The worked example: A to G, then four who did nothing. P12 did not play.
    SELECT jsonb_agg(jsonb_build_object('playerId', ids[n], 'played', played, 'runs', r, 'fours', f, 'sixes', s, 'isOut', o,
                                        'wickets', w, 'catches', c, 'stumpings', st, 'runOuts', ro))
    INTO v_stats
    FROM (VALUES
        (1, TRUE, 52, 6, 2, TRUE, 0, 1, 0, 0), (2, TRUE, 18, 2, 0, TRUE, 0, 2, 1, 0), (3, TRUE, 0, 0, 0, TRUE, 2, 0, 0, 0),
        (4, TRUE, 0, 0, 0, TRUE, 3, 0, 0, 1), (5, FALSE, 0, 0, 0, FALSE, 0, 0, 0, 0), (6, TRUE, 30, 4, 2, FALSE, 1, 0, 0, 0),
        (7, TRUE, 0, 0, 0, TRUE, 0, 0, 0, 0), (8, TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0), (9, TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0),
        (10, TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0), (11, TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0), (12, FALSE, 0, 0, 0, FALSE, 0, 0, 0, 0)
    ) AS t(n, played, r, f, s, o, w, c, st, ro);

    PERFORM sp_save_match_result(v_match, v_stats, v_a, FALSE, v_b, FALSE);
    SELECT string_agg(trim_scale(points)::TEXT, ',' ORDER BY array_position(ids, player_id)) INTO v_got FROM match_players WHERE match_id = v_match;
    ASSERT v_got = '96,54,48,87,0,83,-2,0,0,0,0,0', 'player points: ' || v_got;

    SELECT string_agg(format('%s %s %s', rank, name, trim_scale(points)), ', ') INTO v_first FROM sp_get_leaderboard(v_match, v_users[3], 100);
    ASSERT v_first = format('1 First 489, 1 Player %s 489, 3 Third 279', v_users[2]), 'leaderboard: ' || v_first;
    SELECT string_agg(format('%s %s', rank, is_me), ', ') INTO v_got FROM sp_get_leaderboard(v_match, v_users[3], 1) AS l(rank, name, points, is_me, joined);
    ASSERT v_got = '1 f, 3 t', 'top 1 plus own row: ' || v_got;
    ASSERT (SELECT count(*) FROM sp_get_leaderboard(v_match, v_users[1], 1)) = 1, 'own row in the top is not repeated';
    ASSERT (SELECT count(*) FROM sp_get_leaderboard(v_match, -1, 100)) = 3, 'no own row without a team';

    -- Finalize twice, and saving the same stats again, give the same result.
    PERFORM sp_finalize_match(v_match);
    PERFORM sp_finalize_match(v_match);
    ASSERT (SELECT is_final AND status = 'completed' FROM matches WHERE id = v_match), 'should be final';
    PERFORM sp_save_match_result(v_match, v_stats, v_a, FALSE, v_b, FALSE);
    ASSERT (SELECT NOT is_final AND status = 'completed' FROM matches WHERE id = v_match), 'a correction makes it not final';
    SELECT string_agg(format('%s %s %s', rank, name, trim_scale(points)), ', ') INTO v_got FROM sp_get_leaderboard(v_match, v_users[3], 100);
    ASSERT v_got = v_first, 'repeating changed the result: ' || v_got;

    -- A vice-captain on 83 gives 124.5: half points are kept.
    UPDATE user_teams SET vice_captain_id = ids[6] WHERE user_id = v_users[1] AND match_id = v_match;
    PERFORM sp_recalculate_match(v_match);
    ASSERT (SELECT total_points = 489 - 81 + 54 - 83 + 124.5 FROM user_teams WHERE user_id = v_users[1] AND match_id = v_match), 'half points';

    -- A blocked user disappears and the ranks close up.
    UPDATE users SET status = 2 WHERE id = v_users[1];
    ASSERT (SELECT min(rank) = 1 AND max(joined) = 2 FROM sp_get_leaderboard(v_match, v_users[3], 100)), 'blocked user hidden';

    -- Cancelling and restoring a match with stats must not reopen its teams, even with a later start time.
    UPDATE matches SET status = 'cancelled', is_final = FALSE, start_time = now() + INTERVAL '5 hours' WHERE id = v_match;
    PERFORM sp_update_match(v_match, 'Points Test A', 'PTA', 'Points Test B', 'PTB', 'T20', 'Nowhere', now() + INTERVAL '5 hours', FALSE, NULL, 'upcoming');
    ASSERT (SELECT status = 'live' FROM matches WHERE id = v_match), 'restoring reopened the teams';

    RAISE NOTICE 'Points test passed.';
END $$;
ROLLBACK;
