-- Predictions and My Games, used by GamingBackend.Modules.Cricket.Infrastructure (Dapper).
-- When a question closes is decided by fn_prediction_open in 006_match_functions.sql.
-- Checked by database/tests/predictions_test.sql.

-- Both questions of a match, with the user's answers. AnswerTeamId is NULL when there is no answer.
CREATE OR REPLACE FUNCTION sp_get_predictions(p_user_id BIGINT, p_match_id BIGINT)
RETURNS TABLE (
    Question TEXT, IsOpen BOOLEAN, LocksAtUtc TIMESTAMPTZ, AnswerTeamId BIGINT, Status VARCHAR, Points INT
) AS $$
    SELECT q.question, fn_prediction_open(m, q.question),
           CASE q.question WHEN 'winner' THEN m.start_time ELSE fn_toss_lock_time(m.start_time) END,
           p.answer_team_id, p.status, p.points
    FROM matches m
    CROSS JOIN (VALUES ('winner'), ('toss')) AS q(question)
    LEFT JOIN predictions p ON p.match_id = m.id AND p.user_id = p_user_id AND p.question = q.question
    WHERE m.id = p_match_id;
$$ LANGUAGE sql STABLE;

-- Saves the answers that are given, or none if one of them is refused. NULL leaves a question as it is.
CREATE OR REPLACE FUNCTION sp_save_predictions(
    p_user_id BIGINT, p_match_id BIGINT, p_winner_team_id BIGINT, p_toss_team_id BIGINT
)
RETURNS VOID AS $$
DECLARE
    m matches%ROWTYPE;
BEGIN
    -- The lock makes an admin's change to this match wait until the answers are saved, and the other way round.
    SELECT * INTO m FROM matches WHERE id = p_match_id FOR SHARE;
    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'GA404', MESSAGE = 'Match not found.';
    ELSIF m.status = 'cancelled' THEN
        RAISE EXCEPTION USING ERRCODE = 'GA409', MESSAGE = 'This match was cancelled.';
    ELSIF p_winner_team_id NOT IN (m.team_a_id, m.team_b_id) OR p_toss_team_id NOT IN (m.team_a_id, m.team_b_id) THEN
        RAISE EXCEPTION USING ERRCODE = 'GA400', MESSAGE = 'Choose one of this match''s teams.';
    ELSIF p_winner_team_id IS NOT NULL AND NOT fn_prediction_open(m, 'winner') THEN
        RAISE EXCEPTION USING ERRCODE = 'GA409', MESSAGE = 'This match has started, so the winner question is closed.';
    ELSIF p_toss_team_id IS NOT NULL AND NOT fn_prediction_open(m, 'toss') THEN
        RAISE EXCEPTION USING ERRCODE = 'GA409', MESSAGE = 'The toss question is closed. It closes 60 minutes before the start.';
    END IF;

    INSERT INTO predictions (user_id, match_id, question, answer_team_id)
    SELECT p_user_id, m.id, a.question, a.team_id
    FROM (VALUES ('winner', p_winner_team_id), ('toss', p_toss_team_id)) AS a(question, team_id)
    WHERE a.team_id IS NOT NULL
    ON CONFLICT (user_id, match_id, question) DO UPDATE
        SET answer_team_id = EXCLUDED.answer_team_id, updated_at = now();
END;
$$ LANGUAGE plpgsql;

-- Marks every answer of a match: 10 points if correct, 0 if wrong or void. Called by Finalize, and when a match is
-- cancelled or restored. It always starts from the result, never adds on top, so repeating it changes nothing.
CREATE OR REPLACE FUNCTION sp_mark_predictions(p_match_id BIGINT)
RETURNS VOID AS $$
    UPDATE predictions p SET status = marked.status, points = CASE marked.status WHEN 'correct' THEN 10 ELSE 0 END
    FROM (
        SELECT a.id, CASE
            WHEN NOT m.is_final AND m.status <> 'cancelled' THEN 'pending'
            WHEN result.team_id IS NULL THEN 'void'
            WHEN result.team_id = a.answer_team_id THEN 'correct'
            ELSE 'wrong'
        END AS status
        FROM matches m
        -- A match that was cancelled after the toss has no winner, but its toss still counts.
        CROSS JOIN LATERAL (VALUES
            ('winner', CASE WHEN m.status <> 'cancelled' THEN m.winner_id END),
            ('toss', m.toss_winner_id)
        ) AS result(question, team_id)
        JOIN predictions a ON a.match_id = m.id AND a.question = result.question
        WHERE m.id = p_match_id
    ) marked
    WHERE p.id = marked.id AND p.status <> marked.status;
$$ LANGUAGE sql;

-- The top users over all matches, plus the user's own row if it is lower. Equal points share a rank: 1, 1, 3.
-- A user is ranked from their first correct or wrong answer. Blocked users (status 2) are left out.
CREATE OR REPLACE FUNCTION sp_get_prediction_leaderboard(p_user_id BIGINT, p_limit INT)
RETURNS TABLE (Rank INT, Name TEXT, Points NUMERIC, IsMe BOOLEAN, Joined INT) AS $$
    WITH totals AS (
        SELECT p.user_id, sum(p.points)::NUMERIC AS points
        FROM predictions p
        WHERE p.status IN ('correct', 'wrong')
        GROUP BY p.user_id
    ),
    ranked AS (
        SELECT u.id, fn_player_name(u) AS name, t.points,
               rank() OVER (ORDER BY t.points DESC) AS rank,
               row_number() OVER (ORDER BY t.points DESC, u.id) AS place,
               count(*) OVER () AS joined
        FROM totals t
        JOIN users u ON u.id = t.user_id AND u.status <> 2
    )
    SELECT r.rank::INT, r.name, r.points, r.id = p_user_id, r.joined::INT
    FROM ranked r
    WHERE r.place <= p_limit OR r.id = p_user_id
    ORDER BY r.place;
$$ LANGUAGE sql STABLE;

-- The matches a user has a team or an answer in: live first, then upcoming, then past ones from new to old.
-- Points and ranks of a team count only while its match is live or completed.
CREATE OR REPLACE FUNCTION sp_get_my_games(p_user_id BIGINT, p_limit INT)
RETURNS TABLE (
    MatchId BIGINT, HasTeam BOOLEAN, TeamPoints NUMERIC, TeamRank INT,
    WinnerAnswerTeamId BIGINT, WinnerStatus VARCHAR, WinnerPoints INT,
    TossAnswerTeamId BIGINT, TossStatus VARCHAR, TossPoints INT
) AS $$
    WITH mine AS (
        SELECT m.id, m.start_time, fn_match_status(m.status, m.start_time)::TEXT AS status
        FROM matches m
        WHERE m.id IN (SELECT ut.match_id FROM user_teams ut WHERE ut.user_id = p_user_id
                       UNION
                       SELECT p.match_id FROM predictions p WHERE p.user_id = p_user_id)
    ),
    games AS (
        SELECT id, status IN ('live', 'completed') AS counts, row_number() OVER (
            ORDER BY array_position(ARRAY['live', 'upcoming'], status),
                     CASE status WHEN 'upcoming' THEN start_time END, start_time DESC, id DESC) AS place
        FROM mine
        ORDER BY place
        LIMIT p_limit
    )
    SELECT g.id, ut.id IS NOT NULL,
           CASE WHEN g.counts THEN ut.total_points END,
           CASE WHEN g.counts AND ut.id IS NOT NULL THEN 1 + (
               SELECT count(*)::INT FROM user_teams o
               WHERE o.match_id = g.id AND o.total_points > ut.total_points
                 AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id = o.user_id AND u.status = 2)
           ) END,
           w.answer_team_id, w.status, w.points, t.answer_team_id, t.status, t.points
    FROM games g
    LEFT JOIN user_teams ut ON ut.user_id = p_user_id AND ut.match_id = g.id
    LEFT JOIN predictions w ON w.user_id = p_user_id AND w.match_id = g.id AND w.question = 'winner'
    LEFT JOIN predictions t ON t.user_id = p_user_id AND t.match_id = g.id AND t.question = 'toss'
    ORDER BY g.place;
$$ LANGUAGE sql STABLE;
