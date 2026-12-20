-- PostgreSQL functions used by GamingBackend.Modules.Identity.Infrastructure repositories (Dapper).
-- Dapper matches result columns to C# properties case-insensitively, so unquoted/lower-cased
-- output column names (e.g. mobilenumber) still bind correctly to MobileNumber, etc.

CREATE OR REPLACE FUNCTION sp_get_user_by_mobile(p_mobile_number VARCHAR)
RETURNS TABLE (
    Id BIGINT, MobileNumber VARCHAR, Email VARCHAR, FullName VARCHAR,
    PasswordHash VARCHAR, Status SMALLINT, CreatedAt TIMESTAMPTZ, UpdatedAt TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT u.id, u.mobile_number, u.email, u.full_name, u.password_hash, u.status, u.created_at, u.updated_at
    FROM users u WHERE u.mobile_number = p_mobile_number LIMIT 1;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sp_get_user_by_email(p_email VARCHAR)
RETURNS TABLE (
    Id BIGINT, MobileNumber VARCHAR, Email VARCHAR, FullName VARCHAR,
    PasswordHash VARCHAR, Status SMALLINT, CreatedAt TIMESTAMPTZ, UpdatedAt TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT u.id, u.mobile_number, u.email, u.full_name, u.password_hash, u.status, u.created_at, u.updated_at
    FROM users u WHERE u.email = p_email LIMIT 1;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sp_get_user_by_id(p_id BIGINT)
RETURNS TABLE (
    Id BIGINT, MobileNumber VARCHAR, Email VARCHAR, FullName VARCHAR,
    PasswordHash VARCHAR, Status SMALLINT, CreatedAt TIMESTAMPTZ, UpdatedAt TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT u.id, u.mobile_number, u.email, u.full_name, u.password_hash, u.status, u.created_at, u.updated_at
    FROM users u WHERE u.id = p_id LIMIT 1;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sp_create_user(
    p_mobile_number VARCHAR,
    p_email VARCHAR,
    p_full_name VARCHAR,
    p_password_hash VARCHAR,
    p_status SMALLINT
)
RETURNS BIGINT AS $$
DECLARE
    v_new_id BIGINT;
BEGIN
    INSERT INTO users (mobile_number, email, full_name, password_hash, status, created_at)
    VALUES (p_mobile_number, p_email, p_full_name, p_password_hash, p_status, now())
    RETURNING id INTO v_new_id;
    RETURN v_new_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sp_update_user_status(p_user_id BIGINT, p_status SMALLINT)
RETURNS VOID AS $$
BEGIN
    UPDATE users SET status = p_status, updated_at = now() WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sp_update_user_password(p_user_id BIGINT, p_password_hash VARCHAR)
RETURNS VOID AS $$
BEGIN
    UPDATE users SET password_hash = p_password_hash, updated_at = now() WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sp_get_user_roles(p_user_id BIGINT)
RETURNS TABLE (name VARCHAR) AS $$
BEGIN
    RETURN QUERY
    SELECT r.name FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sp_assign_user_role(p_user_id BIGINT, p_role_name VARCHAR)
RETURNS VOID AS $$
BEGIN
    INSERT INTO user_roles (user_id, role_id)
    SELECT p_user_id, id FROM roles WHERE name = p_role_name
    ON CONFLICT (user_id, role_id) DO NOTHING;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sp_get_role_permissions(p_role_name VARCHAR)
RETURNS TABLE (name VARCHAR) AS $$
BEGIN
    RETURN QUERY
    SELECT p.name
    FROM role_permissions rp
    JOIN permissions p ON p.id = rp.permission_id
    JOIN roles r ON r.id = rp.role_id
    WHERE r.name = p_role_name;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sp_create_refresh_token(
    p_user_id BIGINT,
    p_token VARCHAR,
    p_expires_at TIMESTAMPTZ
)
RETURNS BIGINT AS $$
DECLARE
    v_new_id BIGINT;
BEGIN
    INSERT INTO refresh_tokens (user_id, token, expires_at, created_at)
    VALUES (p_user_id, p_token, p_expires_at, now())
    RETURNING id INTO v_new_id;
    RETURN v_new_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sp_get_refresh_token(p_token VARCHAR)
RETURNS TABLE (
    Id BIGINT, UserId BIGINT, Token VARCHAR, ExpiresAt TIMESTAMPTZ,
    CreatedAt TIMESTAMPTZ, RevokedAt TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT rt.id, rt.user_id, rt.token, rt.expires_at, rt.created_at, rt.revoked_at
    FROM refresh_tokens rt WHERE rt.token = p_token LIMIT 1;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sp_revoke_refresh_token(p_token VARCHAR)
RETURNS VOID AS $$
BEGIN
    UPDATE refresh_tokens SET revoked_at = now() WHERE token = p_token AND revoked_at IS NULL;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sp_purge_expired_refresh_tokens()
RETURNS INTEGER AS $$
DECLARE
    v_deleted_count INTEGER;
BEGIN
    DELETE FROM refresh_tokens WHERE expires_at < now() OR revoked_at IS NOT NULL;
    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    RETURN v_deleted_count;
END;
$$ LANGUAGE plpgsql;
