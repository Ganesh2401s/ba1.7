-- =============================================================================
-- NEON POSTGRESQL EXTENSIONS, ENUMS, VIEWS, TRIGGERS & FUNCTIONS
-- =============================================================================
-- This file contains modular, reusable PostgreSQL building blocks for your
-- Neon database with Better-Auth and Drizzle ORM.
--
-- How to run:
-- 1. Neon SQL Console: Paste and execute directly.
-- 2. Drizzle Migration: Already configured in database/migrations/20260907072029_db-admin/migration.sql
--    Run: bun run db:migrate
-- =============================================================================

-- =============================================================================
-- 1. ENUMS
-- =============================================================================
-- Custom PostgreSQL ENUM types for application roles, statuses, and priorities.
-- Wrapped in DO blocks to ensure idempotent execution (safe to re-run).

DO $$
BEGIN
    -- User application roles
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('admin', 'moderator', 'user', 'guest');
    END IF;

    -- Todo priority levels
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'todo_priority') THEN
        CREATE TYPE todo_priority AS ENUM ('low', 'medium', 'high', 'urgent');
    END IF;

    -- Todo task status
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'todo_status') THEN
        CREATE TYPE todo_status AS ENUM ('pending', 'in_progress', 'completed', 'archived');
    END IF;
END $$;


-- =============================================================================
-- 2. TRIGGERS & TRIGGER FUNCTIONS
-- =============================================================================

-- 2.1 Generic auto-update trigger function for "updated_at" columns
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- Attach updated_at triggers to all core tables
DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trg_sessions_updated_at ON sessions;
CREATE TRIGGER trg_sessions_updated_at
BEFORE UPDATE ON sessions
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trg_accounts_updated_at ON accounts;
CREATE TRIGGER trg_accounts_updated_at
BEFORE UPDATE ON accounts
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trg_verifications_updated_at ON verifications;
CREATE TRIGGER trg_verifications_updated_at
BEFORE UPDATE ON verifications
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- 2.2 Data sanitization trigger: Normalize email and username (trim + lowercase)
CREATE OR REPLACE FUNCTION normalize_user_credentials()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.email IS NOT NULL THEN
        NEW.email = LOWER(TRIM(NEW.email));
    END IF;
    IF NEW.username IS NOT NULL THEN
        NEW.username = LOWER(TRIM(NEW.username));
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_normalize_credentials ON users;
CREATE TRIGGER trg_users_normalize_credentials
BEFORE INSERT OR UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION normalize_user_credentials();


-- =============================================================================
-- 3. VIEWS FOR EASY QUERYING
-- =============================================================================

-- 3.1 Aggregated User Summary View
-- Shows user details along with active sessions count, total todos, and linked OAuth providers
-- Usage: SELECT * FROM user_summary_view WHERE is_premium_user = true;
CREATE OR REPLACE VIEW user_summary_view AS
SELECT
    u.id,
    u.name,
    u.email,
    u.username,
    u.display_username,
    u.role,
    u.is_premium_user,
    u.email_verified,
    u.banned,
    u.ban_reason,
    u.ban_expires,
    u.created_at,
    u.updated_at,
    u.last_login_method,
    COALESCE(s.active_sessions_count, 0) AS active_sessions_count,
    COALESCE(t.total_todos_count, 0) AS total_todos_count,
    COALESCE(a.linked_providers, ARRAY[]::TEXT[]) AS linked_providers
FROM users u
LEFT JOIN (
    SELECT user_id, COUNT(*) AS active_sessions_count
    FROM sessions
    WHERE expires_at > NOW()
    GROUP BY user_id
) s ON u.id = s.user_id
LEFT JOIN (
    SELECT user_id, COUNT(*) AS total_todos_count
    FROM users_todos
    GROUP BY user_id
) t ON u.id = t.user_id
LEFT JOIN (
    SELECT user_id, ARRAY_AGG(DISTINCT provider_id) AS linked_providers
    FROM accounts
    GROUP BY user_id
) a ON u.id = a.user_id;


-- 3.2 Active Sessions View
-- Lists all non-expired user sessions joined with user names and remaining hours
-- Usage: SELECT * FROM active_sessions_view WHERE user_email = 'test@example.com';
CREATE OR REPLACE VIEW active_sessions_view AS
SELECT
    s.id AS session_id,
    s.user_id,
    u.name AS user_name,
    u.email AS user_email,
    u.username,
    s.token,
    s.ip_address,
    s.user_agent,
    s.expires_at,
    s.created_at,
    s.impersonated_by,
    ROUND(EXTRACT(EPOCH FROM (s.expires_at - NOW())) / 3600, 2) AS hours_until_expiration
FROM sessions s
JOIN users u ON s.user_id = u.id
WHERE s.expires_at > NOW();


-- 3.3 Users & Todos Joined View
-- Usage: SELECT * FROM users_todos_view WHERE username = 'alex';
DROP VIEW IF EXISTS users_todos_view CASCADE;
CREATE OR REPLACE VIEW users_todos_view AS
SELECT
    t.id AS todo_id,
    t.todos_title,
    t.todos_desc,
    u.id AS user_id,
    u.name AS user_name,
    u.email AS user_email,
    u.username
FROM users_todos t
JOIN users u ON t.user_id = u.id;


-- 3.4 Banned Users View
-- Usage: SELECT * FROM banned_users_view;
CREATE OR REPLACE VIEW banned_users_view AS
SELECT
    id,
    name,
    email,
    username,
    ban_reason,
    ban_expires,
    CASE 
        WHEN ban_expires IS NULL THEN 'Permanent'
        WHEN ban_expires > NOW() THEN 'Temporary'
        ELSE 'Expired'
    END AS ban_status,
    created_at,
    updated_at
FROM users
WHERE banned = true;


-- =============================================================================
-- 4. FUNCTIONS FOR EASY QUERYING & MANAGEMENT
-- =============================================================================

-- 4.1 Most Recent User
-- Usage: SELECT show_most_recent_user();
CREATE OR REPLACE FUNCTION show_most_recent_user()
RETURNS users.username%TYPE
LANGUAGE plpgsql
AS $$
DECLARE
    v_username TEXT;
BEGIN 
    SELECT username 
    INTO v_username
    FROM users
    ORDER BY created_at DESC
    LIMIT 1;

    RETURN v_username;
END;
$$;


-- 4.2 Search Users Function (Case-insensitive across Name, Username, Email with pagination)
-- Usage: SELECT * FROM search_users('dev', 10, 0);
CREATE OR REPLACE FUNCTION search_users(
    p_query TEXT DEFAULT '',
    p_limit INT DEFAULT 20,
    p_offset INT DEFAULT 0
)
RETURNS TABLE (
    id UUID,
    name TEXT,
    email TEXT,
    username TEXT,
    role TEXT,
    is_premium_user BOOLEAN,
    created_at TIMESTAMP
)
LANGUAGE sql
STABLE
AS $$
    SELECT 
        u.id,
        u.name,
        u.email,
        u.username,
        u.role,
        u.is_premium_user,
        u.created_at
    FROM users u
    WHERE 
        p_query IS NULL 
        OR p_query = ''
        OR u.name ILIKE '%' || p_query || '%'
        OR u.username ILIKE '%' || p_query || '%'
        OR u.email ILIKE '%' || p_query || '%'
    ORDER BY u.created_at DESC
    LIMIT p_limit OFFSET p_offset;
$$;


-- 4.3 Get User by Identifier (Email or Username)
-- Usage: SELECT * FROM get_user_by_identifier('user@domain.com');
CREATE OR REPLACE FUNCTION get_user_by_identifier(
    p_identifier TEXT
)
RETURNS TABLE (
    id UUID,
    name TEXT,
    email TEXT,
    username TEXT,
    role TEXT,
    is_premium_user BOOLEAN,
    banned BOOLEAN,
    created_at TIMESTAMP
)
LANGUAGE sql
STABLE
AS $$
    SELECT 
        u.id,
        u.name,
        u.email,
        u.username,
        u.role,
        u.is_premium_user,
        u.banned,
        u.created_at
    FROM users u
    WHERE 
        LOWER(u.email) = LOWER(TRIM(p_identifier))
        OR LOWER(u.username) = LOWER(TRIM(p_identifier))
    LIMIT 1;
$$;


-- 4.4 Get User Stats in JSONB format
-- Usage: SELECT get_user_stats('user_uuid_here');
CREATE OR REPLACE FUNCTION get_user_stats(
    p_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    v_result JSONB;
BEGIN
    SELECT jsonb_build_object(
        'user_id', u.id,
        'name', u.name,
        'email', u.email,
        'username', u.username,
        'role', u.role,
        'is_premium_user', u.is_premium_user,
        'banned', u.banned,
        'active_sessions_count', (
            SELECT COUNT(*) 
            FROM sessions s 
            WHERE s.user_id = u.id AND s.expires_at > NOW()
        ),
        'total_todos_count', (
            SELECT COUNT(*) 
            FROM users_todos ut 
            WHERE ut.user_id = u.id
        ),
        'linked_providers', (
            SELECT COALESCE(jsonb_agg(DISTINCT a.provider_id), '[]'::jsonb)
            FROM accounts a 
            WHERE a.user_id = u.id
        )
    )
    INTO v_result
    FROM users u
    WHERE u.id = p_user_id;

    RETURN v_result;
END;
$$;


-- 4.5 Cleanup Expired Sessions & Verifications
-- Usage: SELECT cleanup_expired_sessions();
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_deleted_count INTEGER;
BEGIN
    DELETE FROM sessions
    WHERE expires_at < NOW();
    
    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    
    DELETE FROM verifications
    WHERE expires_at < NOW();

    RETURN v_deleted_count;
END;
$$;


-- 4.6 Ban and Unban Management Functions
-- Usage: SELECT ban_user('user_uuid_here', 'Spamming activity', 48); -- 48 hour temporary ban
-- Usage: SELECT ban_user('user_uuid_here', 'Permanent violation');   -- Permanent ban
-- Usage: SELECT unban_user('user_uuid_here');
CREATE OR REPLACE FUNCTION ban_user(
    p_user_id UUID,
    p_reason TEXT DEFAULT 'Administrative ban',
    p_hours INT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE users
    SET 
        banned = true,
        ban_reason = p_reason,
        ban_expires = CASE 
            WHEN p_hours IS NOT NULL THEN NOW() + (p_hours || ' hours')::INTERVAL 
            ELSE NULL 
        END,
        updated_at = NOW()
    WHERE id = p_user_id;
    
    -- Invalidate all active sessions for the banned user
    DELETE FROM sessions WHERE user_id = p_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION unban_user(
    p_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE users
    SET 
        banned = false,
        ban_reason = NULL,
        ban_expires = NULL,
        updated_at = NOW()
    WHERE id = p_user_id;
END;
$$;
