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


-- =============================================================================
-- 5. ADVANCED TODO APPLICATION TABLES, SCHEMAS & CONSTRAINTS
-- =============================================================================

-- Ensure users_todos has all enhanced columns
ALTER TABLE users_todos ADD COLUMN IF NOT EXISTS status todo_status NOT NULL DEFAULT 'pending';
ALTER TABLE users_todos ADD COLUMN IF NOT EXISTS priority todo_priority NOT NULL DEFAULT 'medium';
ALTER TABLE users_todos ADD COLUMN IF NOT EXISTS due_date TIMESTAMP WITH TIME ZONE;
ALTER TABLE users_todos ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE users_todos ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE users_todos ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW();
ALTER TABLE users_todos ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW();

-- Audit & Activity Logging Table (powered by Postgres triggers)
CREATE TABLE IF NOT EXISTS todo_activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    todo_id UUID, -- nullable and unconstrained so audit history survives deletion
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action TEXT NOT NULL, -- 'created', 'status_changed', 'priority_changed', 'updated', 'deleted', 'archived'
    details TEXT,
    old_data JSONB,
    new_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Ensure FK constraint is removed if it previously existed
ALTER TABLE todo_activity_logs DROP CONSTRAINT IF EXISTS todo_activity_logs_todo_id_fkey;

-- Advanced PostgreSQL Indexes (B-tree, GIN for array containment, Composite)
CREATE INDEX IF NOT EXISTS idx_users_todos_user_status ON users_todos(user_id, status);
CREATE INDEX IF NOT EXISTS idx_users_todos_priority ON users_todos(priority);
CREATE INDEX IF NOT EXISTS idx_users_todos_due_date ON users_todos(due_date);
CREATE INDEX IF NOT EXISTS idx_users_todos_created_at ON users_todos(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_todos_tags_gin ON users_todos USING GIN (tags);
CREATE INDEX IF NOT EXISTS idx_todo_activity_logs_user_id ON todo_activity_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_todo_activity_logs_todo_id ON todo_activity_logs(todo_id);


-- =============================================================================
-- 6. ADVANCED TRIGGERS FOR TODO WORKFLOWS
-- =============================================================================

-- 6.1 Updated At Trigger for users_todos
DROP TRIGGER IF EXISTS trg_users_todos_updated_at ON users_todos;
CREATE TRIGGER trg_users_todos_updated_at
BEFORE UPDATE ON users_todos
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- 6.2 Data Sanitization & Title Validation Trigger
CREATE OR REPLACE FUNCTION sanitize_todo_input()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.todos_title = TRIM(NEW.todos_title);
    IF NEW.todos_title = '' OR NEW.todos_title IS NULL THEN
        RAISE EXCEPTION 'Todo title cannot be empty or blank'
            USING ERRCODE = '23514'; -- check_violation
    END IF;

    IF NEW.todos_desc IS NOT NULL THEN
        NEW.todos_desc = TRIM(NEW.todos_desc);
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_todos_sanitize ON users_todos;
CREATE TRIGGER trg_users_todos_sanitize
BEFORE INSERT OR UPDATE ON users_todos
FOR EACH ROW
EXECUTE FUNCTION sanitize_todo_input();

-- 6.3 State Machine / Transition Trigger for Status and Completed_At
CREATE OR REPLACE FUNCTION handle_todo_status_transitions()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- If status transitioned to 'completed'
    IF NEW.status = 'completed' AND (TG_OP = 'INSERT' OR OLD.status != 'completed') THEN
        IF NEW.completed_at IS NULL THEN
            NEW.completed_at = NOW();
        END IF;
    -- If status transitioned away from 'completed'
    ELSIF NEW.status != 'completed' AND (TG_OP = 'UPDATE' AND OLD.status = 'completed') THEN
        NEW.completed_at = NULL;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_todos_status_transition ON users_todos;
CREATE TRIGGER trg_users_todos_status_transition
BEFORE INSERT OR UPDATE ON users_todos
FOR EACH ROW
EXECUTE FUNCTION handle_todo_status_transitions();

-- 6.4 Prevent Editing Archived Todos (Enforce Business Rules in Database)
CREATE OR REPLACE FUNCTION prevent_archived_todo_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD.status = 'archived' AND NEW.status = 'archived' THEN
        IF OLD.todos_title != NEW.todos_title OR OLD.todos_desc IS DISTINCT FROM NEW.todos_desc OR OLD.priority != NEW.priority THEN
            RAISE EXCEPTION 'Cannot modify an archived todo. Please restore/unarchive it first.'
                USING ERRCODE = '22000';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_archived_todo_mutation ON users_todos;
CREATE TRIGGER trg_prevent_archived_todo_mutation
BEFORE UPDATE ON users_todos
FOR EACH ROW
EXECUTE FUNCTION prevent_archived_todo_mutation();

-- 6.5 Full Audit Trail Trigger: Capture every action and diff in JSONB
CREATE OR REPLACE FUNCTION audit_todo_activity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_user_id UUID;
    v_todo_id UUID;
    v_action TEXT;
    v_details TEXT;
    v_old JSONB := NULL;
    v_new JSONB := NULL;
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_user_id := NEW.user_id;
        v_todo_id := NEW.id;
        v_action := 'created';
        v_details := 'Created todo "' || NEW.todos_title || '" with priority ' || NEW.priority::TEXT;
        v_new := to_jsonb(NEW);
    ELSIF TG_OP = 'UPDATE' THEN
        v_user_id := NEW.user_id;
        v_todo_id := NEW.id;
        v_old := to_jsonb(OLD);
        v_new := to_jsonb(NEW);

        IF OLD.status != NEW.status THEN
            v_action := 'status_changed';
            v_details := 'Status changed from ' || OLD.status::TEXT || ' to ' || NEW.status::TEXT;
        ELSIF OLD.priority != NEW.priority THEN
            v_action := 'priority_changed';
            v_details := 'Priority changed from ' || OLD.priority::TEXT || ' to ' || NEW.priority::TEXT;
        ELSE
            v_action := 'updated';
            v_details := 'Updated todo details for "' || NEW.todos_title || '"';
        END IF;
    ELSIF TG_OP = 'DELETE' THEN
        v_user_id := OLD.user_id;
        v_todo_id := OLD.id;
        v_action := 'deleted';
        v_details := 'Deleted todo "' || OLD.todos_title || '"';
        v_old := to_jsonb(OLD);
    END IF;

    INSERT INTO todo_activity_logs (
        todo_id,
        user_id,
        action,
        details,
        old_data,
        new_data,
        created_at
    ) VALUES (
        v_todo_id,
        v_user_id,
        v_action,
        v_details,
        v_old,
        v_new,
        NOW()
    );

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    ELSE
        RETURN NEW;
    END IF;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_todos_audit ON users_todos;
CREATE TRIGGER trg_users_todos_audit
AFTER INSERT OR UPDATE OR DELETE ON users_todos
FOR EACH ROW
EXECUTE FUNCTION audit_todo_activity();


-- =============================================================================
-- 7. ADVANCED VIEWS FOR TODOS
-- =============================================================================

-- 7.1 Comprehensive Todo Summary View with Calculated Flags and Overdue Math
CREATE OR REPLACE VIEW todo_summary_view AS
SELECT
    t.id,
    t.user_id,
    t.todos_title AS title,
    t.todos_desc AS description,
    t.status,
    t.priority,
    t.due_date,
    t.completed_at,
    t.tags,
    t.created_at,
    t.updated_at,
    u.name AS user_name,
    u.email AS user_email,
    u.username,
    -- Computed business logic in view
    CASE
        WHEN t.due_date IS NOT NULL AND t.due_date < NOW() AND t.status NOT IN ('completed', 'archived') THEN true
        ELSE false
    END AS is_overdue,
    CASE
        WHEN t.due_date IS NOT NULL THEN ROUND(EXTRACT(EPOCH FROM (t.due_date - NOW())) / 86400, 1)
        ELSE NULL
    END AS days_until_due,
    COALESCE(log_counts.activity_count, 0) AS activity_count
FROM users_todos t
JOIN users u ON t.user_id = u.id
LEFT JOIN (
    SELECT todo_id, COUNT(*) AS activity_count
    FROM todo_activity_logs
    GROUP BY todo_id
) log_counts ON t.id = log_counts.todo_id;

-- 7.2 Todo Analytics & Metrics View (Aggregated per User)
CREATE OR REPLACE VIEW todo_analytics_view AS
SELECT
    u.id AS user_id,
    u.name AS user_name,
    u.email AS user_email,
    COUNT(t.id) AS total_todos,
    COUNT(t.id) FILTER (WHERE t.status = 'completed') AS completed_count,
    COUNT(t.id) FILTER (WHERE t.status = 'pending') AS pending_count,
    COUNT(t.id) FILTER (WHERE t.status = 'in_progress') AS in_progress_count,
    COUNT(t.id) FILTER (WHERE t.status = 'archived') AS archived_count,
    COUNT(t.id) FILTER (WHERE t.due_date < NOW() AND t.status NOT IN ('completed', 'archived')) AS overdue_count,
    -- Completion rate as a percentage rounded to 1 decimal
    CASE
        WHEN COUNT(t.id) > 0 THEN
            ROUND((COUNT(t.id) FILTER (WHERE t.status = 'completed')::numeric / COUNT(t.id)::numeric) * 100, 1)
        ELSE 0.0
    END AS completion_rate,
    -- Priority breakdowns
    COUNT(t.id) FILTER (WHERE t.priority = 'urgent') AS urgent_count,
    COUNT(t.id) FILTER (WHERE t.priority = 'high') AS high_count,
    COUNT(t.id) FILTER (WHERE t.priority = 'medium') AS medium_count,
    COUNT(t.id) FILTER (WHERE t.priority = 'low') AS low_count,
    MAX(t.updated_at) AS last_todo_activity
FROM users u
LEFT JOIN users_todos t ON u.id = t.user_id
GROUP BY u.id, u.name, u.email;

-- 7.3 Recent Todo Activity Stream View
CREATE OR REPLACE VIEW todo_activity_stream_view AS
SELECT
    l.id AS log_id,
    l.todo_id,
    l.user_id,
    u.name AS user_name,
    u.email AS user_email,
    l.action,
    l.details,
    l.old_data,
    l.new_data,
    l.created_at,
    COALESCE(t.todos_title, l.old_data->>'todos_title', 'Untitled') AS todo_title
FROM todo_activity_logs l
JOIN users u ON l.user_id = u.id
LEFT JOIN users_todos t ON l.todo_id = t.id
ORDER BY l.created_at DESC;


-- =============================================================================
-- 8. ADVANCED STORED FUNCTIONS & PROCEDURES FOR TODOS
-- =============================================================================

-- 8.1 Create Todo Function (with validation and return record)
CREATE OR REPLACE FUNCTION create_todo(
    p_user_id UUID,
    p_title TEXT,
    p_desc TEXT DEFAULT NULL,
    p_priority todo_priority DEFAULT 'medium',
    p_due_date TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    p_tags TEXT[] DEFAULT '{}'
)
RETURNS SETOF users_todos
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    INSERT INTO users_todos (
        user_id,
        todos_title,
        todos_desc,
        priority,
        status,
        due_date,
        tags
    ) VALUES (
        p_user_id,
        p_title,
        p_desc,
        p_priority,
        'pending',
        p_due_date,
        COALESCE(p_tags, '{}'::TEXT[])
    )
    RETURNING *;
END;
$$;

-- 8.2 Toggle Todo Status Function (Atomic flip between pending/in_progress and completed)
CREATE OR REPLACE FUNCTION toggle_todo_status(
    p_todo_id UUID,
    p_user_id UUID
)
RETURNS SETOF users_todos
LANGUAGE plpgsql
AS $$
DECLARE
    v_curr_status todo_status;
    v_new_status todo_status;
BEGIN
    SELECT status INTO v_curr_status
    FROM users_todos
    WHERE id = p_todo_id AND user_id = p_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Todo not found or unauthorized' USING ERRCODE = 'P0002';
    END IF;

    IF v_curr_status = 'completed' THEN
        v_new_status := 'pending';
    ELSE
        v_new_status := 'completed';
    END IF;

    RETURN QUERY
    UPDATE users_todos
    SET status = v_new_status
    WHERE id = p_todo_id AND user_id = p_user_id
    RETURNING *;
END;
$$;

-- 8.3 Advanced Search & Filter Function for Todos
CREATE OR REPLACE FUNCTION search_todos(
    p_user_id UUID,
    p_query TEXT DEFAULT '',
    p_status TEXT DEFAULT NULL,
    p_priority TEXT DEFAULT NULL,
    p_tag TEXT DEFAULT NULL,
    p_limit INT DEFAULT 50,
    p_offset INT DEFAULT 0
)
RETURNS TABLE (
    id UUID,
    user_id UUID,
    title TEXT,
    description TEXT,
    status todo_status,
    priority todo_priority,
    due_date TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    tags TEXT[],
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    is_overdue BOOLEAN,
    days_until_due NUMERIC,
    activity_count BIGINT
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        t.id,
        t.user_id,
        t.todos_title AS title,
        t.todos_desc AS description,
        t.status,
        t.priority,
        t.due_date,
        t.completed_at,
        t.tags,
        t.created_at,
        t.updated_at,
        (t.due_date IS NOT NULL AND t.due_date < NOW() AND t.status NOT IN ('completed', 'archived')) AS is_overdue,
        ROUND(EXTRACT(EPOCH FROM (t.due_date - NOW())) / 86400, 1) AS days_until_due,
        (SELECT COUNT(*) FROM todo_activity_logs al WHERE al.todo_id = t.id) AS activity_count
    FROM users_todos t
    WHERE
        t.user_id = p_user_id
        AND (
            p_query IS NULL OR p_query = ''
            OR t.todos_title ILIKE '%' || p_query || '%'
            OR t.todos_desc ILIKE '%' || p_query || '%'
        )
        AND (
            p_status IS NULL OR p_status = '' OR p_status = 'all'
            OR t.status::TEXT = p_status
        )
        AND (
            p_priority IS NULL OR p_priority = '' OR p_priority = 'all'
            OR t.priority::TEXT = p_priority
        )
        AND (
            p_tag IS NULL OR p_tag = ''
            OR p_tag = ANY(t.tags)
        )
    ORDER BY
        CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END ASC,
        CASE
            WHEN t.priority = 'urgent' THEN 1
            WHEN t.priority = 'high' THEN 2
            WHEN t.priority = 'medium' THEN 3
            WHEN t.priority = 'low' THEN 4
            ELSE 5
        END ASC,
        t.created_at DESC
    LIMIT p_limit OFFSET p_offset;
$$;

-- 8.4 Bulk / Batch Update Todo Status
CREATE OR REPLACE FUNCTION batch_update_todo_status(
    p_todo_ids UUID[],
    p_user_id UUID,
    p_new_status todo_status
)
RETURNS INT
LANGUAGE plpgsql
AS $$
DECLARE
    v_updated_count INT;
BEGIN
    UPDATE users_todos
    SET status = p_new_status
    WHERE id = ANY(p_todo_ids) AND user_id = p_user_id;

    GET DIAGNOSTICS v_updated_count = ROW_COUNT;
    RETURN v_updated_count;
END;
$$;

-- 8.5 Archive Completed Todos Function
CREATE OR REPLACE FUNCTION archive_completed_todos(
    p_user_id UUID,
    p_days_old INT DEFAULT 0
)
RETURNS INT
LANGUAGE plpgsql
AS $$
DECLARE
    v_archived_count INT;
BEGIN
    UPDATE users_todos
    SET status = 'archived'
    WHERE user_id = p_user_id
      AND status = 'completed'
      AND (p_days_old <= 0 OR completed_at < NOW() - (p_days_old || ' days')::INTERVAL);

    GET DIAGNOSTICS v_archived_count = ROW_COUNT;
    RETURN v_archived_count;
END;
$$;

-- 8.6 Get User Todo Dashboard Analytics in JSONB
CREATE OR REPLACE FUNCTION get_user_todo_dashboard(
    p_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    v_stats RECORD;
    v_recent_activity JSONB;
    v_overdue_list JSONB;
    v_result JSONB;
BEGIN
    SELECT * INTO v_stats
    FROM todo_analytics_view
    WHERE user_id = p_user_id;

    -- Aggregate recent 10 activity logs
    SELECT COALESCE(jsonb_agg(act), '[]'::JSONB) INTO v_recent_activity
    FROM (
        SELECT log_id, action, details, created_at, todo_title
        FROM todo_activity_stream_view
        WHERE user_id = p_user_id
        ORDER BY created_at DESC
        LIMIT 10
    ) act;

    -- Aggregate urgent or overdue items
    SELECT COALESCE(jsonb_agg(ov), '[]'::JSONB) INTO v_overdue_list
    FROM (
        SELECT id, todos_title AS title, priority, status, due_date
        FROM users_todos
        WHERE user_id = p_user_id
          AND due_date IS NOT NULL
          AND due_date < NOW()
          AND status NOT IN ('completed', 'archived')
        ORDER BY due_date ASC
        LIMIT 5
    ) ov;

    v_result := jsonb_build_object(
        'user_id', p_user_id,
        'metrics', jsonb_build_object(
            'total_todos', COALESCE(v_stats.total_todos, 0),
            'completed_count', COALESCE(v_stats.completed_count, 0),
            'pending_count', COALESCE(v_stats.pending_count, 0),
            'in_progress_count', COALESCE(v_stats.in_progress_count, 0),
            'archived_count', COALESCE(v_stats.archived_count, 0),
            'overdue_count', COALESCE(v_stats.overdue_count, 0),
            'completion_rate', COALESCE(v_stats.completion_rate, 0.0),
            'urgent_count', COALESCE(v_stats.urgent_count, 0),
            'high_count', COALESCE(v_stats.high_count, 0),
            'medium_count', COALESCE(v_stats.medium_count, 0),
            'low_count', COALESCE(v_stats.low_count, 0),
            'last_todo_activity', v_stats.last_todo_activity
        ),
        'recent_activities', v_recent_activity,
        'overdue_items', v_overdue_list
    );

    RETURN v_result;
END;
$$;

