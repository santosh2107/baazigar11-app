-- Checks blocking and unblocking, deleting an account, name changes and the admin user list.
-- Changes nothing: everything is rolled back. Stops with an error if a result is wrong.
--   docker exec -i baazigar11-postgres psql -U postgres -d baazigar11_dev -v ON_ERROR_STOP=1 < database/tests/users_test.sql

BEGIN;

CREATE FUNCTION pg_temp.new_user(p_name TEXT, p_mobile TEXT, p_role TEXT) RETURNS BIGINT AS $$
DECLARE
    v_id BIGINT;
BEGIN
    INSERT INTO users (mobile_number, full_name, status) VALUES (p_mobile, p_name, 1) RETURNING id INTO v_id;
    PERFORM sp_assign_user_role(v_id, p_role);
    INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (v_id, 'test-token-' || v_id, now() + interval '1 day');
    RETURN v_id;
END;
$$ LANGUAGE plpgsql;

-- Blocks or unblocks. Returns 'done', or the reason it was refused.
CREATE FUNCTION pg_temp.block(p_admin BIGINT, p_user BIGINT, p_blocked BOOLEAN) RETURNS TEXT AS $$
BEGIN
    PERFORM sp_set_user_blocked(p_admin, p_user, p_blocked);
    RETURN 'done';
EXCEPTION WHEN SQLSTATE 'GA400' OR SQLSTATE 'GA404' OR SQLSTATE 'GA409' THEN
    RETURN SQLSTATE || ' ' || SQLERRM;
END;
$$ LANGUAGE plpgsql;

CREATE FUNCTION pg_temp.status(p_user BIGINT) RETURNS SMALLINT AS $$
    SELECT sp_get_user_status(p_user);
$$ LANGUAGE sql;

CREATE FUNCTION pg_temp.live_tokens(p_user BIGINT) RETURNS INT AS $$
    SELECT count(*)::INT FROM refresh_tokens WHERE user_id = p_user AND revoked_at IS NULL;
$$ LANGUAGE sql;

DO $$
DECLARE
    -- Every active SuperAdmin already in the database is set aside, so the test starts with exactly one.
    v_others BIGINT[] := ARRAY(SELECT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id
                               WHERE r.name = 'SuperAdmin');
    v_boss   BIGINT;
    v_boss2  BIGINT;
    v_staff  BIGINT;
    v_asha   BIGINT;
    v_ravi   BIGINT;
    v_got    TEXT;
BEGIN
    UPDATE users SET status = 2 WHERE id = ANY (v_others);
    v_boss  := pg_temp.new_user('Test Boss', '9100000001', 'SuperAdmin');
    v_staff := pg_temp.new_user('Test Support', '9100000002', 'SupportExecutive');
    v_asha  := pg_temp.new_user('Asha Testuser', '9100000003', 'Player');
    v_ravi  := pg_temp.new_user('Ravi Testuser', '9100000004', 'Player');

    -- Blocking
    ASSERT pg_temp.block(v_boss, v_asha, TRUE) = 'done', 'block a player';
    ASSERT pg_temp.status(v_asha) = 2, 'the player is blocked';
    ASSERT pg_temp.live_tokens(v_asha) = 0, 'a blocked player is logged out everywhere';
    ASSERT pg_temp.block(v_boss, v_asha, TRUE) = 'done', 'blocking twice changes nothing';
    ASSERT pg_temp.block(v_boss, v_asha, FALSE) = 'done', 'unblock';
    ASSERT pg_temp.status(v_asha) = 1, 'unblock: status';
    ASSERT pg_temp.live_tokens(v_asha) = 0, 'unblocking does not bring old logins back';
    ASSERT pg_temp.block(v_boss, v_ravi, FALSE) = 'done', 'unblocking an active user changes nothing';
    ASSERT pg_temp.status(v_ravi) = 1, 'unblocking an active user changes nothing: status';

    v_got := pg_temp.block(v_boss, v_boss, TRUE);
    ASSERT v_got LIKE 'GA409%own account%', 'blocking yourself: ' || v_got;
    v_got := pg_temp.block(v_staff, v_boss, TRUE);
    ASSERT v_got LIKE 'GA409%only active SuperAdmin%', 'blocking the last SuperAdmin: ' || v_got;
    ASSERT pg_temp.status(v_boss) = 1 AND pg_temp.live_tokens(v_boss) = 1, 'a refused block changes nothing';
    v_got := pg_temp.block(v_boss, -1, TRUE);
    ASSERT v_got LIKE 'GA404%', 'an unknown user: ' || v_got;

    v_boss2 := pg_temp.new_user('Test Boss Two', '9100000005', 'SuperAdmin');
    ASSERT pg_temp.block(v_boss2, v_boss, TRUE) = 'done', 'a second SuperAdmin can block the first';
    v_got := pg_temp.block(v_boss, v_boss2, TRUE);
    ASSERT v_got LIKE 'GA409%only active SuperAdmin%', 'the second is now the only active one: ' || v_got;
    ASSERT pg_temp.block(v_boss2, v_boss, FALSE) = 'done', 'unblock the first again';
    ASSERT pg_temp.status(v_boss) = 1, 'unblock the first again: status';

    -- Names
    PERFORM sp_update_user_name(v_ravi, 'Ravi Kumar');
    ASSERT (SELECT full_name FROM users WHERE id = v_ravi) = 'Ravi Kumar', 'name saved';

    -- Deleting
    PERFORM sp_delete_user(v_ravi);
    ASSERT (SELECT mobile_number = 'del-' || id AND full_name IS NULL AND email IS NULL AND password_hash IS NULL
                   AND status = 3 AND deleted_at IS NOT NULL FROM users WHERE id = v_ravi), 'personal data removed';
    ASSERT (SELECT count(*) FROM refresh_tokens WHERE user_id = v_ravi) = 0, 'logged out everywhere';
    ASSERT (SELECT count(*) FROM user_roles WHERE user_id = v_ravi) = 0, 'no roles left';
    ASSERT (SELECT fn_player_name(u) FROM users u WHERE id = v_ravi) = 'Deleted player', 'name on leaderboards';
    v_got := pg_temp.block(v_boss, v_ravi, TRUE);
    ASSERT v_got LIKE 'GA409%deleted%', 'a deleted account can not be blocked: ' || v_got;
    PERFORM sp_update_user_name(v_ravi, 'Back Again');
    ASSERT (SELECT full_name IS NULL FROM users WHERE id = v_ravi), 'a deleted account keeps no name';
    PERFORM sp_delete_user(v_ravi);
    ASSERT (SELECT status = 3 FROM users WHERE id = v_ravi), 'deleting twice changes nothing';
    ASSERT pg_temp.new_user('Ravi New', '9100000004', 'Player') > v_ravi, 'the same number can register again';

    -- The admin list
    ASSERT (SELECT string_agg(FullName, ',' ORDER BY Id) FROM sp_list_users('TESTUSER', NULL, 0, 50)) = 'Asha Testuser',
        'search ignores upper and lower case, and a deleted name is gone';
    ASSERT (SELECT FullName FROM sp_list_users('00000003', NULL, 0, 50)) = 'Asha Testuser', 'search by part of the number';
    ASSERT (SELECT FullName FROM sp_list_users(v_asha::TEXT, NULL, 0, 50) WHERE Id = v_asha) = 'Asha Testuser', 'search by id';
    ASSERT (SELECT FullName = 'Deleted player' AND MobileNumber IS NULL AND Status = 3 AND Roles = '{}'
            FROM sp_list_users(NULL, v_ravi, 0, 1)), 'a deleted account in the list';
    ASSERT (SELECT Roles = '{SupportExecutive}' FROM sp_list_users(NULL, v_staff, 0, 1)), 'roles in the list';
    ASSERT (SELECT count(*) FROM sp_list_users('%', NULL, 0, 50)) = 0, '% is an ordinary character';
    -- "Test" is in four names: Test Boss, Test Support, Asha Testuser and Test Boss Two.
    ASSERT (SELECT count(*) = 2 AND min(Total) = 4 FROM sp_list_users('Test', NULL, 2, 2)), 'paging keeps the full total';
    ASSERT (SELECT array_agg(Id) FROM sp_list_users('Test', NULL, 0, 3)) = ARRAY[v_boss2, v_asha, v_staff], 'newest first';

    RAISE NOTICE 'Users test passed.';
END $$;
ROLLBACK;
