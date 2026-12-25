-- Checks when the two questions close, how answers are marked, the overall leaderboard and My Games.
-- Changes nothing: everything is rolled back. Stops with an error if a result is wrong.
--   docker exec -i baazigar11-postgres psql -U postgres -d baazigar11_dev -v ON_ERROR_STOP=1 < database/tests/predictions_test.sql

BEGIN;

-- now() stands still inside a transaction, so the exact minute a question closes can be checked.
CREATE FUNCTION pg_temp.new_match(p_name TEXT, p_starts_in INTERVAL) RETURNS BIGINT AS $$
    SELECT sp_create_match(p_name || ' A', left(p_name, 8) || '1', p_name || ' B', left(p_name, 8) || '2', 'T20', 'Nowhere', now() + p_starts_in, TRUE);
$$ LANGUAGE sql;

-- Edits a match the way the admin site does. NULL keeps the start time or the status.
CREATE FUNCTION pg_temp.edit(p_id BIGINT, p_starts_in INTERVAL, p_status TEXT, p_reopen_toss BOOLEAN DEFAULT FALSE) RETURNS VOID AS $$
    SELECT sp_update_match(v.Id, v.TeamAName, v.TeamAShortName, v.TeamBName, v.TeamBShortName, v.Format, v.Venue,
                           COALESCE(now() + p_starts_in, v.StartTimeUtc), TRUE, NULL, p_status, p_reopen_toss)
    FROM vw_matches v WHERE v.Id = p_id;
$$ LANGUAGE sql;

-- Which questions are open: 'winner,toss', 'winner', 'toss' or ''.
CREATE FUNCTION pg_temp.open(p_id BIGINT) RETURNS TEXT AS $$
    SELECT COALESCE(string_agg(Question, ',' ORDER BY Question DESC) FILTER (WHERE IsOpen), '') FROM sp_get_predictions(-1, p_id);
$$ LANGUAGE sql;

-- Answers one or both questions. Returns 'saved', or the reason it was refused.
CREATE FUNCTION pg_temp.answer(p_user BIGINT, p_id BIGINT, p_winner BIGINT, p_toss BIGINT) RETURNS TEXT AS $$
BEGIN
    PERFORM sp_save_predictions(p_user, p_id, p_winner, p_toss);
    RETURN 'saved';
EXCEPTION WHEN SQLSTATE 'GA400' OR SQLSTATE 'GA404' OR SQLSTATE 'GA409' THEN
    RETURN SQLSTATE || ' ' || SQLERRM;
END;
$$ LANGUAGE plpgsql;

-- A user's marks for a match, such as 'winner correct 10, toss void 0'.
CREATE FUNCTION pg_temp.marks(p_user BIGINT, p_id BIGINT) RETURNS TEXT AS $$
    SELECT string_agg(format('%s %s %s', question, status, points), ', ' ORDER BY question DESC)
    FROM predictions WHERE user_id = p_user AND match_id = p_id;
$$ LANGUAGE sql;

DO $$
DECLARE
    u           BIGINT[];
    v_match     BIGINT;
    v_late      BIGINT;
    v_other     BIGINT;
    a           BIGINT;
    b           BIGINT;
    v_stats     JSONB;
    v_got       TEXT;
    v_expected  TEXT;
BEGIN
    WITH added AS (INSERT INTO users (mobile_number, full_name, status)
                   SELECT '70000000' || n, CASE n WHEN 1 THEN 'Asha' WHEN 2 THEN ' ' WHEN 3 THEN 'Ravi' ELSE 'Late' END, 1
                   FROM generate_series(1, 4) n RETURNING id)
    SELECT array_agg(id ORDER BY id) INTO u FROM added;
    DELETE FROM predictions; -- other matches would change the overall ranks; undone at the end like everything else

    ------------------------------------------------------------------ when the questions close
    ASSERT pg_temp.open(pg_temp.new_match('Lock1', INTERVAL '61 minutes')) = 'winner,toss', 'both open 61 minutes before';
    ASSERT pg_temp.open(pg_temp.new_match('Lock2', INTERVAL '60 minutes')) = 'winner', 'toss closes 60 minutes before';
    ASSERT pg_temp.open(pg_temp.new_match('Lock3', INTERVAL '1 second')) = 'winner', 'winner open until the start';
    ASSERT pg_temp.open(pg_temp.new_match('Lock4', INTERVAL '0')) = '', 'winner closes at the start';

    v_match := pg_temp.new_match('Delay', INTERVAL '3 hours');
    PERFORM pg_temp.edit(v_match, INTERVAL '5 hours', NULL);
    ASSERT pg_temp.open(v_match) = 'winner,toss', 'a delay before the toss question closed moves its lock too';
    PERFORM pg_temp.edit(v_match, INTERVAL '30 minutes', NULL);
    ASSERT pg_temp.open(v_match) = 'winner', 'an earlier start closes the toss question';
    PERFORM pg_temp.edit(v_match, INTERVAL '5 hours', NULL);
    ASSERT pg_temp.open(v_match) = 'winner', 'a delay after it closed must not open it again';
    PERFORM pg_temp.edit(v_match, INTERVAL '6 hours', NULL);
    ASSERT pg_temp.open(v_match) = 'winner', 'nor a second delay';
    ASSERT (SELECT TossClosed FROM sp_get_match(v_match)), 'the admin site sees that it has closed';
    PERFORM pg_temp.edit(v_match, NULL, NULL, TRUE);
    ASSERT pg_temp.open(v_match) = 'winner,toss', 'the admin can open it on purpose';
    ASSERT (SELECT NOT TossClosed FROM sp_get_match(v_match)), 'and that it is open';

    -- Marked live by mistake, with a toss and winner entered, then back to upcoming.
    PERFORM pg_temp.edit(v_match, NULL, 'live');
    ASSERT pg_temp.open(v_match) = '', 'marking a match live closes both';
    PERFORM pg_temp.edit(v_match, NULL, 'upcoming');
    ASSERT pg_temp.open(v_match) = 'winner,toss', 'back to upcoming opens both again';
    SELECT team_a_id, team_b_id INTO a, b FROM matches WHERE id = v_match;
    PERFORM pg_temp.edit(v_match, NULL, 'live');
    PERFORM sp_save_match_result(v_match, '[]', a, FALSE, NULL, FALSE);
    PERFORM pg_temp.edit(v_match, NULL, 'upcoming', TRUE);
    ASSERT pg_temp.open(v_match) = 'winner', 'a toss that is entered never opens again';
    PERFORM pg_temp.edit(v_match, NULL, 'live');
    PERFORM sp_save_match_result(v_match, '[]', NULL, TRUE, NULL, TRUE);
    PERFORM pg_temp.edit(v_match, NULL, 'upcoming', TRUE);
    ASSERT pg_temp.open(v_match) = '', '"no toss" and "no winner" count as entered';

    ------------------------------------------------------------------ answering
    v_late := pg_temp.new_match('Late', INTERVAL '30 minutes');
    v_match := pg_temp.new_match('Main', INTERVAL '2 hours');
    SELECT team_a_id, team_b_id INTO a, b FROM matches WHERE id = v_match;
    ASSERT pg_temp.answer(u[1], v_match, a, b) = 'saved', 'both at once';
    ASSERT pg_temp.answer(u[1], v_match, b, NULL) = 'saved', 'change one';
    SELECT string_agg(format('%s %s %s', Question, AnswerTeamId = b, Status), ', ') INTO v_got FROM sp_get_predictions(u[1], v_match);
    ASSERT v_got = 'winner t pending, toss t pending', 'a question left out keeps its answer: ' || v_got;
    ASSERT (SELECT count(*) = 2 FROM predictions WHERE user_id = u[1]), 'a change replaces the answer';
    ASSERT (SELECT count(*) = 2 AND count(AnswerTeamId) = 0 FROM sp_get_predictions(u[2], v_match)), 'answers of others are never returned';
    ASSERT pg_temp.answer(u[2], v_match, -5, NULL) LIKE 'GA400 Choose one of%', 'another team';
    ASSERT pg_temp.answer(u[2], v_match, a, (SELECT team_a_id FROM matches WHERE id = v_late)) LIKE 'GA400 Choose one of%', 'a team of another match';
    ASSERT pg_temp.answer(u[2], -1, a, NULL) = 'GA404 Match not found.', 'unknown match';
    ASSERT pg_temp.marks(u[2], v_match) IS NULL, 'nothing is saved when one answer is refused';

    SELECT team_a_id, team_b_id INTO a, b FROM matches WHERE id = v_late;
    ASSERT pg_temp.answer(u[4], v_late, a, b) LIKE 'GA409 The toss question is closed.%', 'toss after its lock';
    ASSERT pg_temp.marks(u[4], v_late) IS NULL, 'the winner in the same request is not saved either';
    ASSERT pg_temp.answer(u[4], v_late, a, NULL) = 'saved', 'the winner alone is fine';
    PERFORM pg_temp.edit(v_late, INTERVAL '-1 minute', NULL);
    ASSERT pg_temp.answer(u[4], v_late, b, NULL) LIKE 'GA409 This match has started%', 'winner after the start';
    PERFORM pg_temp.edit(v_late, NULL, 'cancelled');
    ASSERT pg_temp.answer(u[4], v_late, b, NULL) = 'GA409 This match was cancelled.', 'cancelled match';

    ------------------------------------------------------------------ marking
    -- Winner B, toss A. Asha: B and B. The user without a name: A and A. Ravi: only the winner, B.
    SELECT team_a_id, team_b_id INTO a, b FROM matches WHERE id = v_match;
    ASSERT pg_temp.answer(u[2], v_match, a, a) = 'saved' AND pg_temp.answer(u[3], v_match, b, NULL) = 'saved', 'two more users';
    PERFORM sp_save_match_players(v_match, jsonb_build_array(jsonb_build_object('teamId', a, 'name', 'Test P1', 'role', 'BAT', 'credits', 8)));
    SELECT jsonb_build_array(jsonb_build_object('playerId', PlayerId, 'played', TRUE, 'runs', 10, 'fours', 0, 'sixes', 0, 'isOut', FALSE,
                                                'wickets', 0, 'catches', 0, 'stumpings', 0, 'runOuts', 0))
    INTO v_stats FROM sp_get_match_players(v_match, FALSE);
    PERFORM pg_temp.edit(v_match, INTERVAL '-3 hours', NULL);
    PERFORM sp_save_match_result(v_match, v_stats, a, FALSE, b, FALSE);
    ASSERT pg_temp.marks(u[1], v_match) = 'winner pending 0, toss pending 0', 'nothing is marked before Finalize';
    ASSERT (SELECT count(*) = 0 FROM sp_get_prediction_leaderboard(u[1], 100)), 'nobody is ranked before a result';

    PERFORM sp_finalize_match(v_match);
    PERFORM sp_finalize_match(v_match);
    ASSERT pg_temp.marks(u[1], v_match) = 'winner correct 10, toss wrong 0', 'Asha: ' || pg_temp.marks(u[1], v_match);
    ASSERT pg_temp.marks(u[2], v_match) = 'winner wrong 0, toss correct 10', 'no name: ' || pg_temp.marks(u[2], v_match);
    ASSERT pg_temp.marks(u[3], v_match) = 'winner correct 10', 'Ravi answered only one: ' || pg_temp.marks(u[3], v_match);

    -- A corrected stat keeps the marks. A corrected winner takes only the winner points back, until Finalize.
    PERFORM sp_save_match_result(v_match, v_stats, a, FALSE, b, FALSE);
    ASSERT pg_temp.marks(u[1], v_match) = 'winner correct 10, toss wrong 0', 'the same result keeps the marks';
    PERFORM sp_save_match_result(v_match, v_stats, a, FALSE, a, FALSE);
    ASSERT pg_temp.marks(u[1], v_match) = 'winner pending 0, toss wrong 0', 'a changed winner: ' || pg_temp.marks(u[1], v_match);
    PERFORM sp_finalize_match(v_match);
    ASSERT pg_temp.marks(u[1], v_match) = 'winner wrong 0, toss wrong 0', 'corrected: ' || pg_temp.marks(u[1], v_match);
    ASSERT pg_temp.marks(u[2], v_match) = 'winner correct 10, toss correct 10', 'corrected: ' || pg_temp.marks(u[2], v_match);
    PERFORM sp_save_match_result(v_match, v_stats, NULL, TRUE, NULL, TRUE);
    PERFORM sp_finalize_match(v_match);
    ASSERT pg_temp.marks(u[2], v_match) = 'winner void 0, toss void 0', 'no winner, no toss: ' || pg_temp.marks(u[2], v_match);
    PERFORM sp_save_match_result(v_match, v_stats, a, FALSE, b, FALSE);
    PERFORM sp_finalize_match(v_match);

    -- Cancelled before the toss: both void. After it: the toss still counts. Restored: nothing is marked.
    v_other := pg_temp.new_match('Cancel', INTERVAL '2 hours');
    SELECT team_a_id, team_b_id INTO a, b FROM matches WHERE id = v_other;
    ASSERT pg_temp.answer(u[1], v_other, a, a) = 'saved', 'before the cancellation';
    PERFORM pg_temp.edit(v_other, NULL, 'cancelled');
    ASSERT pg_temp.marks(u[1], v_other) = 'winner void 0, toss void 0', 'cancelled before the toss';
    PERFORM pg_temp.edit(v_other, NULL, 'upcoming');
    ASSERT pg_temp.marks(u[1], v_other) = 'winner pending 0, toss pending 0', 'restored';
    ASSERT pg_temp.open(v_other) = 'winner,toss', 'restored early enough, so both are open again';
    PERFORM pg_temp.edit(v_other, NULL, 'live');
    PERFORM sp_save_match_result(v_other, '[]', a, FALSE, a, FALSE);
    PERFORM pg_temp.edit(v_other, NULL, 'cancelled');
    ASSERT pg_temp.marks(u[1], v_other) = 'winner void 0, toss correct 10', 'cancelled after the toss: ' || pg_temp.marks(u[1], v_other);

    ------------------------------------------------------------------ overall leaderboard: Asha 10 + 10, no name 10, Ravi 10
    SELECT string_agg(format('%s %s %s %s %s', Rank, Name, Points, IsMe, Joined), ', ') INTO v_got FROM sp_get_prediction_leaderboard(u[3], 100);
    v_expected := format('1 Asha 20 f 3, 2 Player %s 10 f 3, 2 Ravi 10 t 3', u[2]);
    ASSERT v_got = v_expected, 'leaderboard: ' || v_got;
    SELECT string_agg(format('%s %s', Rank, IsMe), ', ') INTO v_got FROM sp_get_prediction_leaderboard(u[3], 1);
    ASSERT v_got = '1 f, 2 t', 'top 1 plus the own row: ' || v_got;
    ASSERT (SELECT count(*) = 3 FROM sp_get_prediction_leaderboard(u[4], 100)), 'only pending or void answers: not ranked';
    UPDATE users SET status = 2 WHERE id = u[1];
    SELECT string_agg(format('%s %s', Rank, Joined), ', ') INTO v_got FROM sp_get_prediction_leaderboard(u[3], 100);
    ASSERT v_got = '1 2, 1 2', 'a blocked user is hidden and the ranks close up: ' || v_got;
    UPDATE users SET status = 1 WHERE id = u[1];

    ------------------------------------------------------------------ My Games
    -- Teams in the finished main match (50, 80 and 80 points), and one in the cancelled match.
    SELECT array_agg(id ORDER BY id) INTO STRICT u FROM users WHERE id = ANY (u);
    INSERT INTO user_teams (user_id, match_id, captain_id, vice_captain_id, total_points)
    SELECT x.user_id, x.match_id, p.lo, p.hi, x.points
    FROM (VALUES (u[1], v_match, 50), (u[2], v_match, 80), (u[3], v_match, 80), (u[1], v_other, 70)) AS x(user_id, match_id, points),
         (SELECT min(id) AS lo, max(id) AS hi FROM players) p;
    v_late := pg_temp.new_match('Soon', INTERVAL '3 hours');
    ASSERT pg_temp.answer(u[1], v_late, (SELECT team_a_id FROM matches WHERE id = v_late), NULL) = 'saved', 'soon';
    v_late := pg_temp.new_match('Far', INTERVAL '3 days');
    ASSERT pg_temp.answer(u[1], v_late, (SELECT team_b_id FROM matches WHERE id = v_late), NULL) = 'saved', 'far';
    v_late := pg_temp.new_match('Now', INTERVAL '3 hours');
    ASSERT pg_temp.answer(u[1], v_late, NULL, (SELECT team_a_id FROM matches WHERE id = v_late)) = 'saved', 'now';
    PERFORM pg_temp.edit(v_late, INTERVAL '-5 minutes', NULL);

    SELECT string_agg(concat_ws(' ', split_part(v.TeamAName, ' ', 1), v.Status, g.HasTeam, g.TeamPoints::INT, g.TeamRank, g.WinnerStatus, g.WinnerPoints, g.TossStatus, g.TossPoints), ', ' ORDER BY g.ordinality)
    INTO v_got FROM sp_get_my_games(u[1], 100) WITH ORDINALITY g JOIN vw_matches v ON v.Id = g.MatchId;
    ASSERT (SELECT array_agg(MatchId) FROM sp_get_my_games(u[1], 2)) = (SELECT (array_agg(MatchId))[1:2] FROM sp_get_my_games(u[1], 100)), 'the limit keeps the first ones';
    v_expected := 'Now live f pending 0, Soon upcoming f pending 0, Far upcoming f pending 0, '
               || 'Cancel cancelled t void 0 correct 10, Main completed t 50 3 correct 10 wrong 0';
    ASSERT v_got = v_expected, 'my games: ' || v_got;
    ASSERT (SELECT TeamRank = 1 FROM sp_get_my_games(u[3], 100)), 'equal points share the first rank';
    ASSERT (SELECT count(*) = 0 FROM sp_get_my_games(-1, 100)), 'a user without games';
    UPDATE users SET status = 2 WHERE id = u[2];
    ASSERT (SELECT TeamRank = 2 FROM sp_get_my_games(u[1], 100) WHERE MatchId = v_match), 'a blocked user does not count in the rank';

    RAISE NOTICE 'Predictions test passed.';
END $$;
ROLLBACK;
