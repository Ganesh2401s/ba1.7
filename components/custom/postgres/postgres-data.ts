export interface EnumItem {
  name: string;
  values: string[];
  usedBy: string;
  note?: string;
}

export interface ColumnItem {
  name: string;
  type: string;
  constraint: string;
  purpose: string;
  enhanced?: boolean;
}

export interface TableItem {
  name: string;
  group: "Auth" | "Todos" | "Audit";
  source: string;
  description: string;
  pkStrategy: string;
  columns: ColumnItem[];
}

export interface IndexItem {
  name: string;
  table: string;
  type: "B-tree" | "Composite B-tree" | "GIN";
  columns: string;
  purpose: string;
  source: string;
}

export interface TriggerItem {
  name: string;
  table: string;
  timing: string;
  event: string;
  fnName: string;
  behavior: string;
  category: "Auth & Core" | "Todo Workflows";
  sql?: string;
}

export interface ViewItem {
  name: string;
  group: "Auth & Users" | "Todos & Audit";
  source: string;
  description: string;
  sqlFeatures: string[];
  endpoint?: string;
  sql: string;
}

export interface FunctionItem {
  name: string;
  signature: string;
  group: "User & Session" | "Todo Workflows";
  language: "plpgsql" | "sql";
  volatility?: "STABLE" | "VOLATILE";
  returns: string;
  behavior: string;
  wrapper?: string;
  endpoint?: string;
  sql: string;
}

export interface ApiMappingItem {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  path: string;
  wrapper: string;
  dbObjects: string;
  group: "/api/db" | "/api/todos";
}

export const STATS = [
  { label: "Custom Enums", value: 3, detail: "Native PG enum types" },
  { label: "Tables", value: 6, detail: "Auth + enhanced todos + audit" },
  { label: "Custom Indexes", value: 10, detail: "B-tree, composite & GIN" },
  { label: "Triggers", value: 10, detail: "6 trigger functions" },
  { label: "Views", value: 8, detail: "SQL + Drizzle tracked" },
  { label: "Stored Functions", value: 13, detail: "SQL & PL/pgSQL" },
] as const;

export const ENUMS: EnumItem[] = [
  {
    name: "user_role",
    values: ["admin", "moderator", "user", "guest"],
    usedBy: "Application role enum",
    note: "users.role is currently TEXT for Better Auth admin plugin compatibility.",
  },
  {
    name: "todo_priority",
    values: ["low", "medium", "high", "urgent"],
    usedBy: "users_todos.priority, create_todo()",
  },
  {
    name: "todo_status",
    values: ["pending", "in_progress", "completed", "archived"],
    usedBy: "users_todos.status, batch_update_todo_status()",
  },
];

export const TABLES: TableItem[] = [
  {
    name: "users",
    group: "Auth",
    source: "database/schema/auth-schema.ts",
    description:
      "Core Better Auth user records with moderation, username plugin, last login tracking, and custom premium flag.",
    pkStrategy: "UUIDv7 (pg_catalog.uuidv7())",
    columns: [
      { name: "id", type: "UUID", constraint: "PK, DEFAULT pg_catalog.uuidv7()", purpose: "Time-ordered primary key for B-tree locality" },
      { name: "name", type: "TEXT", constraint: "NOT NULL", purpose: "Display name" },
      { name: "email", type: "TEXT", constraint: "NOT NULL, UNIQUE", purpose: "Normalized via trigger on write" },
      { name: "email_verified", type: "BOOLEAN", constraint: "NOT NULL, DEFAULT false", purpose: "OTP/email verification flag" },
      { name: "username", type: "TEXT", constraint: "UNIQUE", purpose: "Normalized via trigger on write" },
      { name: "display_username", type: "TEXT", constraint: "nullable", purpose: "Original casing for UI" },
      { name: "role", type: "TEXT", constraint: "nullable", purpose: "Admin plugin RBAC role" },
      { name: "banned", type: "BOOLEAN", constraint: "DEFAULT false", purpose: "Managed by ban_user() / unban_user()" },
      { name: "ban_reason / ban_expires", type: "TEXT / TIMESTAMP", constraint: "nullable", purpose: "Drives banned_users_view status" },
      { name: "last_login_method", type: "TEXT", constraint: "nullable", purpose: "Better Auth lastLoginMethod plugin" },
      { name: "is_premium_user", type: "BOOLEAN", constraint: "NOT NULL, DEFAULT false", purpose: "Custom additionalField on Better Auth user", enhanced: true },
      { name: "created_at / updated_at", type: "TIMESTAMP", constraint: "NOT NULL, DEFAULT now()", purpose: "updated_at maintained by trigger" },
    ],
  },
  {
    name: "sessions",
    group: "Auth",
    source: "database/schema/auth-schema.ts",
    description:
      "Active authentication sessions with impersonation metadata and automatic cascade deletion when a user is removed.",
    pkStrategy: "UUIDv7 (pg_catalog.uuidv7())",
    columns: [
      { name: "id", type: "UUID", constraint: "PK, DEFAULT pg_catalog.uuidv7()", purpose: "Session identifier" },
      { name: "token", type: "TEXT", constraint: "NOT NULL, UNIQUE", purpose: "Opaque session token" },
      { name: "user_id", type: "UUID", constraint: "NOT NULL, FK → users.id (CASCADE)", purpose: "Session owner" },
      { name: "expires_at", type: "TIMESTAMP", constraint: "NOT NULL", purpose: "Filtered by active_sessions_view & cleanup" },
      { name: "ip_address / user_agent", type: "TEXT", constraint: "nullable", purpose: "Client metadata" },
      { name: "impersonated_by", type: "TEXT", constraint: "nullable", purpose: "Admin impersonation audit field" },
      { name: "created_at / updated_at", type: "TIMESTAMP", constraint: "NOT NULL", purpose: "updated_at maintained by trigger" },
    ],
  },
  {
    name: "accounts",
    group: "Auth",
    source: "database/schema/auth-schema.ts",
    description:
      "Linked OAuth and credential accounts per user. Updated for Better Auth 1.7.3+ (legacy issuer column removed).",
    pkStrategy: "UUIDv7 (pg_catalog.uuidv7())",
    columns: [
      { name: "id", type: "UUID", constraint: "PK, DEFAULT pg_catalog.uuidv7()", purpose: "Account link identifier" },
      { name: "account_id", type: "TEXT", constraint: "NOT NULL", purpose: "Provider-specific account ID" },
      { name: "provider_id", type: "TEXT", constraint: "NOT NULL", purpose: "Aggregated in user_summary_view & get_user_stats()" },
      { name: "user_id", type: "UUID", constraint: "NOT NULL, FK → users.id (CASCADE)", purpose: "Account owner" },
      { name: "access_token / refresh_token / id_token", type: "TEXT", constraint: "nullable", purpose: "OAuth tokens & expiries" },
      { name: "scope / password", type: "TEXT", constraint: "nullable", purpose: "OAuth scopes or hashed credential password" },
      { name: "created_at / updated_at", type: "TIMESTAMP", constraint: "NOT NULL", purpose: "updated_at maintained by trigger" },
    ],
  },
  {
    name: "verifications",
    group: "Auth",
    source: "database/schema/auth-schema.ts",
    description: "Short-lived email OTP and verification tokens purged by cleanup_expired_sessions().",
    pkStrategy: "UUIDv7 (pg_catalog.uuidv7())",
    columns: [
      { name: "id", type: "UUID", constraint: "PK, DEFAULT pg_catalog.uuidv7()", purpose: "Record identifier" },
      { name: "identifier", type: "TEXT", constraint: "NOT NULL (indexed)", purpose: "Target email / identifier" },
      { name: "value", type: "TEXT", constraint: "NOT NULL", purpose: "OTP or verification value" },
      { name: "expires_at", type: "TIMESTAMP", constraint: "NOT NULL", purpose: "Purged when expired" },
      { name: "created_at / updated_at", type: "TIMESTAMP", constraint: "NOT NULL", purpose: "updated_at maintained by trigger" },
    ],
  },
  {
    name: "users_todos",
    group: "Todos",
    source: "database/schema/app-schema.ts + neon_helpers.sql",
    description:
      "Enhanced task table guarded by 5 PostgreSQL triggers for sanitization, timestamps, status transitions, archive immutability, and full JSONB auditing.",
    pkStrategy: "UUID (gen_random_uuid() in schema; uuidv7() in initial migration)",
    columns: [
      { name: "id", type: "UUID", constraint: "PK", purpose: "Task identifier" },
      { name: "user_id", type: "UUID", constraint: "NOT NULL, FK → users.id (CASCADE)", purpose: "Task owner" },
      { name: "todos_title", type: "TEXT", constraint: "NOT NULL", purpose: "Trimmed & non-blank enforced by trigger" },
      { name: "todos_desc", type: "TEXT", constraint: "nullable", purpose: "Trimmed by sanitize trigger" },
      { name: "status", type: "todo_status", constraint: "NOT NULL, DEFAULT 'pending'", purpose: "Native enum workflow state", enhanced: true },
      { name: "priority", type: "todo_priority", constraint: "NOT NULL, DEFAULT 'medium'", purpose: "Native enum used in sorting & analytics", enhanced: true },
      { name: "due_date", type: "TIMESTAMPTZ", constraint: "nullable", purpose: "Drives is_overdue & days_until_due", enhanced: true },
      { name: "completed_at", type: "TIMESTAMPTZ", constraint: "nullable", purpose: "Auto-managed by status transition trigger", enhanced: true },
      { name: "tags", type: "TEXT[]", constraint: "NOT NULL, DEFAULT '{}'", purpose: "Native array column with GIN index", enhanced: true },
      { name: "created_at", type: "TIMESTAMPTZ", constraint: "NOT NULL, DEFAULT NOW()", purpose: "Timezone-aware creation timestamp", enhanced: true },
      { name: "updated_at", type: "TIMESTAMPTZ", constraint: "NOT NULL, DEFAULT NOW()", purpose: "Auto-updated by trigger", enhanced: true },
    ],
  },
  {
    name: "todo_activity_logs",
    group: "Audit",
    source: "database/schema/app-schema.ts + neon_helpers.sql",
    description:
      "Immutable audit table populated solely by trg_users_todos_audit. Drops the todo_id foreign key intentionally so history survives deletions.",
    pkStrategy: "UUID (gen_random_uuid())",
    columns: [
      { name: "id", type: "UUID", constraint: "PK, DEFAULT gen_random_uuid()", purpose: "Log entry ID" },
      { name: "todo_id", type: "UUID", constraint: "Nullable, NO FK constraint", purpose: "Preserves log history after todo DELETE", enhanced: true },
      { name: "user_id", type: "UUID", constraint: "NOT NULL, FK → users.id (CASCADE)", purpose: "Actor / task owner" },
      { name: "action", type: "TEXT", constraint: "NOT NULL", purpose: "created | status_changed | priority_changed | updated | deleted" },
      { name: "details", type: "TEXT", constraint: "nullable", purpose: "Human-readable description built in PL/pgSQL" },
      { name: "old_data", type: "JSONB", constraint: "nullable", purpose: "Full to_jsonb(OLD) row snapshot", enhanced: true },
      { name: "new_data", type: "JSONB", constraint: "nullable", purpose: "Full to_jsonb(NEW) row snapshot", enhanced: true },
      { name: "created_at", type: "TIMESTAMPTZ", constraint: "NOT NULL, DEFAULT NOW()", purpose: "Event timestamp" },
    ],
  },
];

export const INDEXES: IndexItem[] = [
  { name: "sessions_userId_idx", table: "sessions", type: "B-tree", columns: "(user_id)", purpose: "Fast session lookup and bulk invalidation on ban", source: "auth-schema.ts" },
  { name: "accounts_userId_idx", table: "accounts", type: "B-tree", columns: "(user_id)", purpose: "Fast linked OAuth provider lookup per user", source: "auth-schema.ts" },
  { name: "verifications_identifier_idx", table: "verifications", type: "B-tree", columns: "(identifier)", purpose: "Fast OTP & verification record lookup", source: "auth-schema.ts" },
  { name: "idx_users_todos_user_status", table: "users_todos", type: "Composite B-tree", columns: "(user_id, status)", purpose: "Accelerates per-user board filtering & status counts", source: "app-schema.ts + SQL" },
  { name: "idx_users_todos_priority", table: "users_todos", type: "B-tree", columns: "(priority)", purpose: "Priority filtering and breakdown queries", source: "app-schema.ts + SQL" },
  { name: "idx_users_todos_due_date", table: "users_todos", type: "B-tree", columns: "(due_date)", purpose: "Overdue item scans and deadline alerts", source: "app-schema.ts + SQL" },
  { name: "idx_users_todos_created_at", table: "users_todos", type: "B-tree", columns: "(created_at DESC)", purpose: "Newest-first ordering (ASC in app-schema.ts, DESC in SQL)", source: "app-schema.ts + SQL" },
  { name: "idx_users_todos_tags_gin", table: "users_todos", type: "GIN", columns: "USING GIN (tags)", purpose: "Inverted index for native TEXT[] array tag queries", source: "neon_helpers.sql" },
  { name: "idx_todo_activity_logs_user_id", table: "todo_activity_logs", type: "Composite B-tree", columns: "(user_id, created_at DESC)", purpose: "Fast per-user activity timeline feed", source: "app-schema.ts + SQL" },
  { name: "idx_todo_activity_logs_todo_id", table: "todo_activity_logs", type: "B-tree", columns: "(todo_id)", purpose: "Fast per-todo activity_count aggregation", source: "app-schema.ts + SQL" },
];

export const TRIGGERS: TriggerItem[] = [
  {
    name: "trg_users_updated_at",
    table: "users",
    timing: "BEFORE",
    event: "UPDATE",
    fnName: "update_updated_at_column()",
    category: "Auth & Core",
    behavior: "Automatically refreshes updated_at = NOW() on every user update.",
  },
  {
    name: "trg_sessions_updated_at",
    table: "sessions",
    timing: "BEFORE",
    event: "UPDATE",
    fnName: "update_updated_at_column()",
    category: "Auth & Core",
    behavior: "Automatically refreshes updated_at = NOW() on every session update.",
  },
  {
    name: "trg_accounts_updated_at",
    table: "accounts",
    timing: "BEFORE",
    event: "UPDATE",
    fnName: "update_updated_at_column()",
    category: "Auth & Core",
    behavior: "Automatically refreshes updated_at = NOW() on every account update.",
  },
  {
    name: "trg_verifications_updated_at",
    table: "verifications",
    timing: "BEFORE",
    event: "UPDATE",
    fnName: "update_updated_at_column()",
    category: "Auth & Core",
    behavior: "Automatically refreshes updated_at = NOW() on every verification update.",
  },
  {
    name: "trg_users_todos_updated_at",
    table: "users_todos",
    timing: "BEFORE",
    event: "UPDATE",
    fnName: "update_updated_at_column()",
    category: "Todo Workflows",
    behavior: "Automatically refreshes updated_at = NOW() on every todo update.",
  },
  {
    name: "trg_users_normalize_credentials",
    table: "users",
    timing: "BEFORE",
    event: "INSERT OR UPDATE",
    fnName: "normalize_user_credentials()",
    category: "Auth & Core",
    behavior: "Lowercases and trims email and username before writing to disk.",
    sql: `CREATE OR REPLACE FUNCTION normalize_user_credentials()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.email IS NOT NULL THEN
        NEW.email = LOWER(TRIM(NEW.email));
    END IF;
    IF NEW.username IS NOT NULL THEN
        NEW.username = LOWER(TRIM(NEW.username));
    END IF;
    RETURN NEW;
END;
$$;`,
  },
  {
    name: "trg_users_todos_sanitize",
    table: "users_todos",
    timing: "BEFORE",
    event: "INSERT OR UPDATE",
    fnName: "sanitize_todo_input()",
    category: "Todo Workflows",
    behavior: "Trims title & description; rejects empty, blank, or null titles with ERRCODE '23514' (check_violation).",
    sql: `CREATE OR REPLACE FUNCTION sanitize_todo_input()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.todos_title = TRIM(NEW.todos_title);
    IF NEW.todos_title = '' OR NEW.todos_title IS NULL THEN
        RAISE EXCEPTION 'Todo title cannot be empty or blank'
            USING ERRCODE = '23514';
    END IF;
    IF NEW.todos_desc IS NOT NULL THEN
        NEW.todos_desc = TRIM(NEW.todos_desc);
    END IF;
    RETURN NEW;
END;
$$;`,
  },
  {
    name: "trg_users_todos_status_transition",
    table: "users_todos",
    timing: "BEFORE",
    event: "INSERT OR UPDATE",
    fnName: "handle_todo_status_transitions()",
    category: "Todo Workflows",
    behavior: "Database state machine: sets completed_at = NOW() when entering 'completed' (if null), clears completed_at = NULL when leaving 'completed'.",
    sql: `CREATE OR REPLACE FUNCTION handle_todo_status_transitions()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.status = 'completed' AND (TG_OP = 'INSERT' OR OLD.status != 'completed') THEN
        IF NEW.completed_at IS NULL THEN
            NEW.completed_at = NOW();
        END IF;
    ELSIF NEW.status != 'completed' AND (TG_OP = 'UPDATE' AND OLD.status = 'completed') THEN
        NEW.completed_at = NULL;
    END IF;
    RETURN NEW;
END;
$$;`,
  },
  {
    name: "trg_prevent_archived_todo_mutation",
    table: "users_todos",
    timing: "BEFORE",
    event: "UPDATE",
    fnName: "prevent_archived_todo_mutation()",
    category: "Todo Workflows",
    behavior: "Prevents editing title, description (IS DISTINCT FROM), or priority while both old and new status remain 'archived' (ERRCODE '22000'). Unarchive first to edit.",
    sql: `CREATE OR REPLACE FUNCTION prevent_archived_todo_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.status = 'archived' AND NEW.status = 'archived' THEN
        IF OLD.todos_title != NEW.todos_title
           OR OLD.todos_desc IS DISTINCT FROM NEW.todos_desc
           OR OLD.priority != NEW.priority THEN
            RAISE EXCEPTION 'Cannot modify an archived todo. Please restore/unarchive it first.'
                USING ERRCODE = '22000';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;`,
  },
  {
    name: "trg_users_todos_audit",
    table: "users_todos",
    timing: "AFTER",
    event: "INSERT OR UPDATE OR DELETE",
    fnName: "audit_todo_activity()",
    category: "Todo Workflows",
    behavior: "Logs every write with classified action (created, status_changed, priority_changed, updated, deleted), summary text, and full JSONB OLD/NEW snapshots into todo_activity_logs.",
    sql: `CREATE OR REPLACE FUNCTION audit_todo_activity()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO todo_activity_logs (todo_id, user_id, action, details, new_data)
        VALUES (NEW.id, NEW.user_id, 'created',
                'Created todo "' || NEW.todos_title || '" with priority ' || NEW.priority::TEXT,
                to_jsonb(NEW));
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO todo_activity_logs (todo_id, user_id, action, details, old_data, new_data)
        VALUES (NEW.id, NEW.user_id,
                CASE WHEN OLD.status != NEW.status THEN 'status_changed'
                     WHEN OLD.priority != NEW.priority THEN 'priority_changed'
                     ELSE 'updated' END,
                'Updated todo "' || NEW.todos_title || '"',
                to_jsonb(OLD), to_jsonb(NEW));
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO todo_activity_logs (todo_id, user_id, action, details, old_data)
        VALUES (OLD.id, OLD.user_id, 'deleted',
                'Deleted todo "' || OLD.todos_title || '"',
                to_jsonb(OLD));
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$;`,
  },
];

export const VIEWS: ViewItem[] = [
  {
    name: "user_summary_view",
    group: "Auth & Users",
    source: "neon_helpers.sql",
    description: "One row per user aggregating active session count, total todos count, and distinct linked OAuth providers.",
    sqlFeatures: ["3 LEFT JOIN subqueries", "COALESCE", "ARRAY_AGG(DISTINCT)"],
    endpoint: "GET /api/db/views/summary",
    sql: `CREATE OR REPLACE VIEW user_summary_view AS
SELECT u.id, u.name, u.email, u.username, u.role, u.is_premium_user,
    COALESCE(s.active_sessions_count, 0) AS active_sessions_count,
    COALESCE(t.total_todos_count, 0) AS total_todos_count,
    COALESCE(a.linked_providers, ARRAY[]::TEXT[]) AS linked_providers
FROM users u
LEFT JOIN (SELECT user_id, COUNT(*) AS active_sessions_count FROM sessions WHERE expires_at > NOW() GROUP BY user_id) s ON u.id = s.user_id
LEFT JOIN (SELECT user_id, COUNT(*) AS total_todos_count FROM users_todos GROUP BY user_id) t ON u.id = t.user_id
LEFT JOIN (SELECT user_id, ARRAY_AGG(DISTINCT provider_id) AS linked_providers FROM accounts GROUP BY user_id) a ON u.id = a.user_id;`,
  },
  {
    name: "active_sessions_view",
    group: "Auth & Users",
    source: "neon_helpers.sql",
    description: "Lists all non-expired sessions joined with user details and remaining hours until expiration.",
    sqlFeatures: ["INNER JOIN", "EXTRACT(EPOCH)", "NOW() filter"],
    endpoint: "GET /api/db/views/active-sessions",
    sql: `CREATE OR REPLACE VIEW active_sessions_view AS
SELECT s.id AS session_id, s.user_id, u.name AS user_name, u.email AS user_email,
    s.ip_address, s.user_agent, s.expires_at, s.impersonated_by,
    ROUND(EXTRACT(EPOCH FROM (s.expires_at - NOW())) / 3600, 2) AS hours_until_expiration
FROM sessions s
JOIN users u ON s.user_id = u.id
WHERE s.expires_at > NOW();`,
  },
  {
    name: "banned_users_view",
    group: "Auth & Users",
    source: "neon_helpers.sql",
    description: "Filters banned accounts and computes ban_status ('Permanent', 'Temporary', or 'Expired').",
    sqlFeatures: ["CASE expression", "WHERE banned = true"],
    endpoint: "GET /api/db/views/banned",
    sql: `CREATE OR REPLACE VIEW banned_users_view AS
SELECT id, name, email, username, ban_reason, ban_expires,
    CASE
        WHEN ban_expires IS NULL THEN 'Permanent'
        WHEN ban_expires > NOW() THEN 'Temporary'
        ELSE 'Expired'
    END AS ban_status
FROM users
WHERE banned = true;`,
  },
  {
    name: "users_todos_view",
    group: "Auth & Users",
    source: "views-schema.ts + neon_helpers.sql",
    description: "Joined view of todo records with owner name, email, and username.",
    sqlFeatures: ["INNER JOIN", "Drizzle pgView"],
    endpoint: "GET /api/db/views/todos",
    sql: `CREATE OR REPLACE VIEW users_todos_view AS
SELECT t.id AS todo_id, t.todos_title, t.todos_desc,
    u.id AS user_id, u.name AS user_name, u.email AS user_email, u.username
FROM users_todos t
JOIN users u ON t.user_id = u.id;`,
  },
  {
    name: "user_view",
    group: "Auth & Users",
    source: "views-schema.ts",
    description: "Drizzle-tracked view mirroring the users table (tracked via db:push).",
    sqlFeatures: ["Drizzle pgView"],
    sql: `export const userView = pgView("user_view").as((qb) =>
  qb.select().from(users)
);`,
  },
  {
    name: "todo_summary_view",
    group: "Todos & Audit",
    source: "neon_helpers.sql",
    description: "Enriched todo projection computing is_overdue, days_until_due, and activity_count directly in SQL.",
    sqlFeatures: ["CASE overdue math", "EXTRACT(EPOCH)", "Aggregated LEFT JOIN"],
    endpoint: "GET /api/todos/view/summary",
    sql: `CREATE OR REPLACE VIEW todo_summary_view AS
SELECT t.id, t.user_id, t.todos_title AS title, t.todos_desc AS description,
    t.status, t.priority, t.due_date, t.completed_at, t.tags,
    u.name AS user_name, u.email AS user_email,
    CASE WHEN t.due_date IS NOT NULL AND t.due_date < NOW() AND t.status NOT IN ('completed', 'archived') THEN true ELSE false END AS is_overdue,
    CASE WHEN t.due_date IS NOT NULL THEN ROUND(EXTRACT(EPOCH FROM (t.due_date - NOW())) / 86400, 1) ELSE NULL END AS days_until_due,
    COALESCE(log_counts.activity_count, 0) AS activity_count
FROM users_todos t
JOIN users u ON t.user_id = u.id
LEFT JOIN (SELECT todo_id, COUNT(*) AS activity_count FROM todo_activity_logs GROUP BY todo_id) log_counts ON t.id = log_counts.todo_id;`,
  },
  {
    name: "todo_analytics_view",
    group: "Todos & Audit",
    source: "neon_helpers.sql",
    description: "Per-user rollup of status counts, overdue count, rounded completion rate %, priority breakdown, and last activity.",
    sqlFeatures: ["COUNT(*) FILTER (WHERE ...)", "GROUP BY", "Completion % math"],
    sql: `CREATE OR REPLACE VIEW todo_analytics_view AS
SELECT u.id AS user_id, u.name AS user_name,
    COUNT(t.id) AS total_todos,
    COUNT(t.id) FILTER (WHERE t.status = 'completed') AS completed_count,
    COUNT(t.id) FILTER (WHERE t.status = 'pending') AS pending_count,
    COUNT(t.id) FILTER (WHERE t.status = 'in_progress') AS in_progress_count,
    COUNT(t.id) FILTER (WHERE t.status = 'archived') AS archived_count,
    COUNT(t.id) FILTER (WHERE t.due_date < NOW() AND t.status NOT IN ('completed', 'archived')) AS overdue_count,
    CASE WHEN COUNT(t.id) > 0
         THEN ROUND((COUNT(t.id) FILTER (WHERE t.status = 'completed')::numeric / COUNT(t.id)::numeric) * 100, 1)
         ELSE 0.0 END AS completion_rate,
    MAX(t.updated_at) AS last_todo_activity
FROM users u
LEFT JOIN users_todos t ON u.id = t.user_id
GROUP BY u.id, u.name, u.email;`,
  },
  {
    name: "todo_activity_stream_view",
    group: "Todos & Audit",
    source: "neon_helpers.sql",
    description: "Reverse-chronological audit feed that falls back to old_data->>'todos_title' so deleted todos keep their title.",
    sqlFeatures: ["JSONB ->> extraction", "LEFT JOIN fallback", "ORDER BY DESC"],
    endpoint: "GET /api/todos/view/activity",
    sql: `CREATE OR REPLACE VIEW todo_activity_stream_view AS
SELECT l.id AS log_id, l.todo_id, l.user_id, u.name AS user_name,
    l.action, l.details, l.old_data, l.new_data, l.created_at,
    COALESCE(t.todos_title, l.old_data->>'todos_title', 'Untitled') AS todo_title
FROM todo_activity_logs l
JOIN users u ON l.user_id = u.id
LEFT JOIN users_todos t ON l.todo_id = t.id
ORDER BY l.created_at DESC;`,
  },
];

export const FUNCTIONS: FunctionItem[] = [
  {
    name: "show_most_recent_user",
    signature: "show_most_recent_user()",
    group: "User & Session",
    language: "plpgsql",
    returns: "users.username%TYPE",
    behavior: "Returns the username of the most recently created user.",
    wrapper: "getMostRecentUser()",
    endpoint: "GET /api/db/recent-user",
    sql: `SELECT show_most_recent_user();`,
  },
  {
    name: "search_users",
    signature: "search_users(p_query, p_limit, p_offset)",
    group: "User & Session",
    language: "sql",
    volatility: "STABLE",
    returns: "TABLE(id, name, email, username, role, is_premium_user, created_at)",
    behavior: "Paginated case-insensitive ILIKE search across name, username, and email.",
    wrapper: "searchUsers(query, limit, offset)",
    endpoint: "GET /api/db/search-users",
    sql: `SELECT * FROM search_users('dev', 20, 0);`,
  },
  {
    name: "get_user_by_identifier",
    signature: "get_user_by_identifier(p_identifier)",
    group: "User & Session",
    language: "sql",
    volatility: "STABLE",
    returns: "TABLE(id, name, email, username, role, is_premium_user, banned, created_at)",
    behavior: "Normalized lookup matching either email or username (LOWER + TRIM).",
    wrapper: "getUserByIdentifier(identifier)",
    endpoint: "GET /api/db/user-by-identifier",
    sql: `SELECT * FROM get_user_by_identifier('user@domain.com');`,
  },
  {
    name: "get_user_stats",
    signature: "get_user_stats(p_user_id)",
    group: "User & Session",
    language: "plpgsql",
    volatility: "STABLE",
    returns: "JSONB",
    behavior: "Builds a single-roundtrip JSONB object containing profile fields, active sessions count, total todos, and linked_providers via jsonb_agg(DISTINCT).",
    wrapper: "getUserStats(userId)",
    endpoint: "GET /api/db/user-stats/:userId",
    sql: `SELECT get_user_stats('0192...'::uuid);`,
  },
  {
    name: "cleanup_expired_sessions",
    signature: "cleanup_expired_sessions()",
    group: "User & Session",
    language: "plpgsql",
    returns: "INTEGER",
    behavior: "Deletes expired sessions and verifications, returning deleted session count using GET DIAGNOSTICS ... ROW_COUNT.",
    wrapper: "cleanupExpiredSessions()",
    endpoint: "POST /api/db/cleanup-sessions",
    sql: `SELECT cleanup_expired_sessions();`,
  },
  {
    name: "ban_user",
    signature: "ban_user(p_user_id, p_reason, p_hours)",
    group: "User & Session",
    language: "plpgsql",
    returns: "VOID",
    behavior: "Sets ban fields (permanent if p_hours IS NULL, else NOW() + interval) and immediately deletes all active sessions for that user.",
    wrapper: "banUser(userId, reason, durationHours)",
    endpoint: "POST /api/db/ban-user",
    sql: `SELECT ban_user('0192...'::uuid, 'Spamming', 48);`,
  },
  {
    name: "unban_user",
    signature: "unban_user(p_user_id)",
    group: "User & Session",
    language: "plpgsql",
    returns: "VOID",
    behavior: "Clears banned, ban_reason, and ban_expires flags.",
    wrapper: "unbanUser(userId)",
    endpoint: "POST /api/db/unban-user",
    sql: `SELECT unban_user('0192...'::uuid);`,
  },
  {
    name: "create_todo",
    signature: "create_todo(p_user_id, p_title, p_desc, p_priority, p_due_date, p_tags)",
    group: "Todo Workflows",
    language: "plpgsql",
    returns: "SETOF users_todos",
    behavior: "Inserts a 'pending' todo and returns the inserted record after sanitize, status-transition, and audit triggers fire.",
    wrapper: "createTodoItem(params)",
    endpoint: "POST /api/todos",
    sql: `SELECT * FROM create_todo(
  '0192...'::uuid, 'Ship docs', 'Explain Postgres features',
  'high'::todo_priority, NOW() + INTERVAL '2 days', ARRAY['postgres', 'docs']
);`,
  },
  {
    name: "toggle_todo_status",
    signature: "toggle_todo_status(p_todo_id, p_user_id)",
    group: "Todo Workflows",
    language: "plpgsql",
    returns: "SETOF users_todos",
    behavior: "Atomic ownership-checked flip between 'completed' and 'pending'. Raises ERRCODE 'P0002' if not found or unauthorized.",
    wrapper: "toggleTodoStatusItem(todoId, userId)",
    endpoint: "PATCH /api/todos/:id/toggle",
    sql: `SELECT * FROM toggle_todo_status('todo-uuid'::uuid, 'user-uuid'::uuid);`,
  },
  {
    name: "search_todos",
    signature: "search_todos(p_user_id, p_query, p_status, p_priority, p_tag, p_limit, p_offset)",
    group: "Todo Workflows",
    language: "sql",
    volatility: "STABLE",
    returns: "TABLE(..., is_overdue, days_until_due, activity_count)",
    behavior: "Multi-filter search (ILIKE, status, priority, p_tag = ANY(t.tags)) with computed fields and custom sort (incomplete first → urgent to low → newest).",
    wrapper: "searchTodosList(params)",
    endpoint: "GET /api/todos",
    sql: `SELECT * FROM search_todos('user-uuid'::uuid, 'postgres', 'pending', 'high', 'docs', 50, 0);`,
  },
  {
    name: "batch_update_todo_status",
    signature: "batch_update_todo_status(p_todo_ids UUID[], p_user_id, p_new_status)",
    group: "Todo Workflows",
    language: "plpgsql",
    returns: "INT",
    behavior: "Bulk status transition using a native UUID[] array parameter (WHERE id = ANY(p_todo_ids)). Returns ROW_COUNT.",
    wrapper: "batchUpdateTodoStatus(ids, userId, status)",
    endpoint: "POST /api/todos/batch-status",
    sql: `SELECT batch_update_todo_status(
  ARRAY['id-1'::uuid, 'id-2'::uuid], 'user-uuid'::uuid, 'completed'::todo_status
) AS count;`,
  },
  {
    name: "archive_completed_todos",
    signature: "archive_completed_todos(p_user_id, p_days_old)",
    group: "Todo Workflows",
    language: "plpgsql",
    returns: "INT",
    behavior: "Archives completed todos older than p_days_old days (or all completed todos when <= 0). Returns ROW_COUNT.",
    wrapper: "archiveCompletedTodos(userId, daysOld)",
    endpoint: "POST /api/todos/archive-completed",
    sql: `SELECT archive_completed_todos('user-uuid'::uuid, 7) AS count;`,
  },
  {
    name: "get_user_todo_dashboard",
    signature: "get_user_todo_dashboard(p_user_id)",
    group: "Todo Workflows",
    language: "plpgsql",
    volatility: "STABLE",
    returns: "JSONB",
    behavior: "Single-query dashboard combining todo_analytics_view metrics, latest 10 activity logs, and top 5 overdue todos into one JSONB payload.",
    wrapper: "getUserTodoDashboard(userId)",
    endpoint: "GET /api/todos/dashboard",
    sql: `SELECT get_user_todo_dashboard('user-uuid'::uuid) AS dashboard;`,
  },
];

export const API_MAPPINGS: ApiMappingItem[] = [
  { method: "GET", path: "/api/db/recent-user", wrapper: "getMostRecentUser()", dbObjects: "show_most_recent_user()", group: "/api/db" },
  { method: "GET", path: "/api/db/search-users", wrapper: "searchUsers()", dbObjects: "search_users()", group: "/api/db" },
  { method: "GET", path: "/api/db/user-by-identifier", wrapper: "getUserByIdentifier()", dbObjects: "get_user_by_identifier()", group: "/api/db" },
  { method: "GET", path: "/api/db/user-stats/:userId", wrapper: "getUserStats()", dbObjects: "get_user_stats()", group: "/api/db" },
  { method: "POST", path: "/api/db/cleanup-sessions", wrapper: "cleanupExpiredSessions()", dbObjects: "cleanup_expired_sessions()", group: "/api/db" },
  { method: "POST", path: "/api/db/ban-user", wrapper: "banUser()", dbObjects: "ban_user()", group: "/api/db" },
  { method: "POST", path: "/api/db/unban-user", wrapper: "unbanUser()", dbObjects: "unban_user()", group: "/api/db" },
  { method: "GET", path: "/api/db/views/summary", wrapper: "getUserSummaries()", dbObjects: "user_summary_view", group: "/api/db" },
  { method: "GET", path: "/api/db/views/active-sessions", wrapper: "getActiveSessionsView()", dbObjects: "active_sessions_view", group: "/api/db" },
  { method: "GET", path: "/api/db/views/todos", wrapper: "getUsersTodosView()", dbObjects: "users_todos_view", group: "/api/db" },
  { method: "GET", path: "/api/db/views/banned", wrapper: "getBannedUsersView()", dbObjects: "banned_users_view", group: "/api/db" },
  { method: "GET", path: "/api/todos/dashboard", wrapper: "getUserTodoDashboard()", dbObjects: "get_user_todo_dashboard()", group: "/api/todos" },
  { method: "GET", path: "/api/todos", wrapper: "searchTodosList()", dbObjects: "search_todos()", group: "/api/todos" },
  { method: "GET", path: "/api/todos/view/summary", wrapper: "getTodoSummaryView()", dbObjects: "todo_summary_view", group: "/api/todos" },
  { method: "GET", path: "/api/todos/view/activity", wrapper: "getTodoActivityStream()", dbObjects: "todo_activity_stream_view", group: "/api/todos" },
  { method: "POST", path: "/api/todos", wrapper: "createTodoItem()", dbObjects: "create_todo() + triggers", group: "/api/todos" },
  { method: "PATCH", path: "/api/todos/:id/toggle", wrapper: "toggleTodoStatusItem()", dbObjects: "toggle_todo_status() + triggers", group: "/api/todos" },
  { method: "PATCH", path: "/api/todos/:id", wrapper: "updateTodoItem()", dbObjects: "UPDATE + all 5 todo triggers", group: "/api/todos" },
  { method: "DELETE", path: "/api/todos/:id", wrapper: "deleteTodoItem()", dbObjects: "DELETE + audit DELETE snapshot", group: "/api/todos" },
  { method: "POST", path: "/api/todos/batch-status", wrapper: "batchUpdateTodoStatus()", dbObjects: "batch_update_todo_status(UUID[])", group: "/api/todos" },
  { method: "POST", path: "/api/todos/archive-completed", wrapper: "archiveCompletedTodos()", dbObjects: "archive_completed_todos()", group: "/api/todos" },
];

export const COMMANDS = [
  { cmd: "bun run db:apply-sql", desc: "Apply neon_helpers.sql (enums, triggers, views, indexes, functions) to Neon" },
  { cmd: "bun run db:generate", desc: "Generate a Drizzle migration from database/schema/*" },
  { cmd: "bun run db:migrate", desc: "Apply generated Drizzle migrations" },
  { cmd: "bun run db:push", desc: "Push Drizzle schema changes directly to Neon" },
  { cmd: "bun run db:seed", desc: "Reset & seed sample users and todos with drizzle-seed" },
  { cmd: "bun run db:studio", desc: "Open Drizzle Studio visual browser" },
];

export const IMPLEMENTATION_NOTES = [
  {
    title: "Functions vs. Procedures",
    body: "All 13 server-side routines in neon_helpers.sql use CREATE OR REPLACE FUNCTION (SQL / PL/pgSQL) rather than CALL-based CREATE PROCEDURE statements.",
  },
  {
    title: "GIN Index & Array Operator",
    body: "idx_users_todos_tags_gin accelerates containment/overlap operators (@>, <@, &&). search_todos() currently filters with p_tag = ANY(t.tags), so switching to t.tags @> ARRAY[p_tag] lets Postgres use the GIN index directly.",
  },
  {
    title: "Dual Source of Truth",
    body: "Core tables plus user_view and users_todos_view live in Drizzle schema files, while functions, triggers, the GIN index, and the other 6 views are defined only in database/neon_helpers.sql (applied via bun run db:apply-sql).",
  },
  {
    title: "Minor Schema vs. SQL Drift",
    body: "users_todos.id uses gen_random_uuid() in app-schema.ts vs. uuidv7() in the initial migration; created_at indexes are DESC in SQL vs. default ASC in app-schema.ts; and audit_todo_activity() emits 'status_changed' when archiving (comment also lists 'archived').",
  },
  {
    title: "Drizzle 1.0.0-rc.6 Raw Query Helper",
    body: "database/drizzle.ts exports extractRows() to safely unwrap .rows from db.execute() across Drizzle's NeonRawExecuteResult single/array union type.",
  },
];
