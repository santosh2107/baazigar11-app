-- Fantasy team functions used by GamingBackend.Modules.Cricket.Infrastructure (Dapper).
-- Team rules (11 players, credits, roles) are in FantasyTeamRules.cs. What must hold at the exact
-- moment of saving, the match still being open and every player still being in it, is checked here.

CREATE OR REPLACE FUNCTION sp_get_user_team(p_user_id BIGINT, p_match_id BIGINT)
RETURNS TABLE (
    PlayerIds BIGINT[], CaptainId BIGINT, ViceCaptainId BIGINT, TotalPoints NUMERIC, UpdatedAtUtc TIMESTAMPTZ
) AS $$
    SELECT ARRAY(SELECT utp.player_id FROM user_team_players utp WHERE utp.user_team_id = ut.id ORDER BY utp.player_id),
           ut.captain_id, ut.vice_captain_id, ut.total_points, ut.updated_at
    FROM user_teams ut
    WHERE ut.user_id = p_user_id AND ut.match_id = p_match_id;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION sp_get_player_names(p_player_ids BIGINT[])
RETURNS SETOF VARCHAR AS $$
    SELECT name FROM players WHERE id = ANY (p_player_ids) ORDER BY name;
$$ LANGUAGE sql STABLE;

-- One team per user and match: saving again replaces it.
CREATE OR REPLACE FUNCTION sp_save_user_team(
    p_user_id BIGINT, p_match_id BIGINT, p_player_ids BIGINT[], p_captain_id BIGINT, p_vice_captain_id BIGINT
)
RETURNS VOID AS $$
DECLARE
    v_status    TEXT;
    v_team_id   BIGINT;
BEGIN
    -- The lock makes an admin's change to this match wait until the team is saved, and the other way round.
    SELECT fn_match_status(status, start_time) INTO v_status FROM matches WHERE id = p_match_id FOR SHARE;
    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'GA404', MESSAGE = 'Match not found.';
    ELSIF v_status <> 'upcoming' THEN
        RAISE EXCEPTION USING ERRCODE = 'GA409', MESSAGE = 'This match is no longer open, so teams are locked.';
    ELSIF (SELECT count(*) FROM match_players WHERE match_id = p_match_id AND player_id = ANY (p_player_ids))
          <> cardinality(p_player_ids) THEN
        RAISE EXCEPTION USING ERRCODE = 'GA409', MESSAGE = 'The players of this match just changed. Check your team and save again.';
    END IF;

    INSERT INTO user_teams (user_id, match_id, captain_id, vice_captain_id)
    VALUES (p_user_id, p_match_id, p_captain_id, p_vice_captain_id)
    ON CONFLICT (user_id, match_id) DO UPDATE
        SET captain_id = EXCLUDED.captain_id, vice_captain_id = EXCLUDED.vice_captain_id, updated_at = now()
    RETURNING id INTO v_team_id;

    DELETE FROM user_team_players WHERE user_team_id = v_team_id;
    INSERT INTO user_team_players (user_team_id, player_id) SELECT v_team_id, unnest(p_player_ids);
END;
$$ LANGUAGE plpgsql;
