# PostgreSQL Architecture & Feature Reference

This project runs on **Neon PostgreSQL** with **Drizzle ORM** (`1.0.0-rc.6`), **Better Auth** (`1.7.32`), and **Hono** (`5.0.6`). Instead of keeping all business logic in TypeScript, it pushes validation, state transitions, auditing, search, analytics, and maintenance directly into PostgreSQL using enums, enhanced columns, GIN/composite indexes, triggers, views, and PL/pgSQL/SQL functions.

> **Terminology note:** All server-side routines in [neon_helpers.sql](./database/neon_helpers.sql) are implemented as PostgreSQL `FUNCTION`s (`CREATE OR REPLACE FUNCTION`), not `CREATE PROCEDURE` routines.

---

## High-Level Flow

```mermaid
flowchart LR
    UI["Next.js App & Todo Board UI"] --> API["Hono API (/api/db/*, /api/todos/*)"]
    API --> NQ["database/neon-queries.ts"]
    API --> TQ["database/todo-queries.ts"]
    NQ --> DB["database/drizzle.ts (Neon Pool + extractRows)"]
    TQ --> DB
    DB --> FN["13 Stored Functions (SQL / PL/pgSQL)"]
    DB --> VW["8 Views"]
    FN --> TBL["Tables (auth + users_todos)"]
    TBL --> TRG["10 Triggers (6 Trigger Functions)"]
    TRG --> AUDIT["todo_activity_logs (JSONB Snapshots)"]
    AUDIT --> VW
```

### Source File Map

| File | Responsibility |
| --- | --- |
| [`database/neon_helpers.sql`](./database/neon_helpers.sql) | Master idempotent SQL script defining enums, triggers, views, enhanced columns, audit table, indexes, and stored functions |
| [`database/apply-sql.ts`](./database/apply-sql.ts) | Runner for `bun run db:apply-sql`; reads and executes `neon_helpers.sql` via Neon `Pool` |
| [`database/drizzle.ts`](./database/drizzle.ts) | Neon serverless `Pool`, Drizzle instance (`relations`), and `extractRows()` helper for raw `db.execute()` results |
| [`database/schema/enums.ts`](./database/schema/enums.ts) | Drizzle definitions for `user_role`, `todo_priority`, and `todo_status` enums |
| [`database/schema/auth-schema.ts`](./database/schema/auth-schema.ts) | Better Auth tables (`users`, `sessions`, `accounts`, `verifications`) and `authRelations` |
| [`database/schema/app-schema.ts`](./database/schema/app-schema.ts) | Enhanced `users_todos`, `todo_activity_logs`, indexes, and `appRelations` |
| [`database/schema/views-schema.ts`](./database/schema/views-schema.ts) | Drizzle-tracked views (`user_view`, `users_todos_view`) |
| [`database/neon-queries.ts`](./database/neon-queries.ts) | Typed wrappers for user/session management functions and auth views |
| [`database/todo-queries.ts`](./database/todo-queries.ts) | Typed wrappers for todo functions, views, and dashboard JSONB payload |
| [`app/api/routes/postgres.route.ts`](./app/api/routes/postgres.route.ts) | Hono routes mounted at `/api/db` |
| [`app/api/routes/todos.route.ts`](./app/api/routes/todos.route.ts) | Hono routes mounted at `/api/todos` |
| [`database/seed.ts`](./database/seed.ts) | Resets and seeds sample users and todos using `drizzle-seed` |
| [`components/custom/todos/postgres-architecture-modal.tsx`](./components/custom/todos/postgres-architecture-modal.tsx) | In-app modal summarizing the Postgres todo architecture and sample SQL |

---

## Inventory Summary

| Category | Count | Details |
| --- | --- | --- |
| Custom Enums | **3** | `user_role`, `todo_priority`, `todo_status` |
| Tables | **6** | 4 Better Auth tables + `users_todos` + `todo_activity_logs` |
| Custom Indexes | **10** | 3 auth B-tree + 6 todo/audit B-tree (composite & single) + 1 GIN array index |
| Trigger Functions | **6** | Generic timestamp, credential normalization, todo sanitization, status machine, archive lock, JSONB audit |
| Attached Triggers | **10** | 5 on auth/todo `updated_at`, 1 on `users`, 4 workflow triggers on `users_todos` |
| Views | **8** | 4 auth/user views in SQL + `user_view` (Drizzle) + 3 todo/audit views |
| Stored Functions | **13** | 7 user/session management + 6 todo workflow/analytics functions |

---

## 1. Custom PostgreSQL Enums

Created idempotently in `neon_helpers.sql` (`DO $$ ... IF NOT EXISTS (SELECT 1 FROM pg_type ...)`) and mirrored in `database/schema/enums.ts`:

| Enum Type | Values | Used By |
| --- | --- | --- |
| `user_role` | `'admin'`, `'moderator'`, `'user'`, `'guest'` | Application role enum *(note: `users.role` is currently `TEXT` for Better Auth admin plugin compatibility)* |
| `todo_priority` | `'low'`, `'medium'`, `'high'`, `'urgent'` | `users_todos.priority`, `create_todo()` |
| `todo_status` | `'pending'`, `'in_progress'`, `'completed'`, `'archived'` | `users_todos.status`, `batch_update_todo_status()` |

---

## 2. Tables & Enhanced Columns

### Core Better Auth Tables (`auth-schema.ts`)

All four tables use **UUIDv7** primary keys via `pg_catalog.uuidv7()` so keys are time-ordered for better B-tree index locality and reduced page splits.

- **`users`**: `id`, `name`, `email` (`UNIQUE`), `email_verified`, `image`, `created_at`, `updated_at`, `role`, `banned`, `ban_reason`, `ban_expires`, `last_login_method`, `username` (`UNIQUE`), `display_username`, `is_premium_user` (custom Better Auth field, default `false`).
- **`sessions`**: `id`, `expires_at`, `token` (`UNIQUE`), `created_at`, `updated_at`, `ip_address`, `user_agent`, `user_id` (`FK → users.id ON DELETE CASCADE`), `impersonated_by`.
- **`accounts`**: `id`, `account_id`, `provider_id`, `user_id` (`FK → users.id ON DELETE CASCADE`), `access_token`, `refresh_token`, `id_token`, `access_token_expires_at`, `refresh_token_expires_at`, `scope`, `password`, `created_at`, `updated_at`. *(Legacy `issuer` column from Better Auth 1.7.0–1.7.2 was removed for 1.7.3+.)*
- **`verifications`**: `id`, `identifier`, `value`, `expires_at`, `created_at`, `updated_at`.

### Enhanced `users_todos` Table (`app-schema.ts` + `neon_helpers.sql`)

Originally a minimal table (`id`, `user_id`, `todos_title`, `todos_desc`), extended idempotently with `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`:

| Column | Type | Default / Constraint | Purpose |
| --- | --- | --- | --- |
| `id` | `UUID` | PK (`gen_random_uuid()` in schema; `uuidv7()` in initial migration) | Primary identifier |
| `user_id` | `UUID` | `NOT NULL`, `FK → users.id ON DELETE CASCADE` | Task owner |
| `todos_title` | `TEXT` | `NOT NULL` | Trimmed & rejected if blank by trigger |
| `todos_desc` | `TEXT` | nullable | Trimmed by trigger |
| `status` | `todo_status` | `NOT NULL DEFAULT 'pending'` | Workflow state |
| `priority` | `todo_priority` | `NOT NULL DEFAULT 'medium'` | Sorting & dashboard priority breakdown |
| `due_date` | `TIMESTAMPTZ` | nullable | Drives `is_overdue` and `days_until_due` calculations |
| `completed_at` | `TIMESTAMPTZ` | nullable | Automatically set/cleared by status transition trigger |
| `tags` | `TEXT[]` | `NOT NULL DEFAULT '{}'` | Native PostgreSQL array indexed with GIN |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Timezone-aware creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Auto-updated on `UPDATE` by trigger |

### Audit Table: `todo_activity_logs` (`app-schema.ts` + `neon_helpers.sql`)

Written automatically by the `trg_users_todos_audit` trigger — application code never inserts into it directly.

| Column | Type | Constraint | Purpose |
| --- | --- | --- | --- |
| `id` | `UUID` | PK (`gen_random_uuid()`) | Log entry ID |
| `todo_id` | `UUID` | Nullable, **intentionally no FK** | Audit history survives todo deletion (`DROP CONSTRAINT IF EXISTS todo_activity_logs_todo_id_fkey`) |
| `user_id` | `UUID` | `NOT NULL`, `FK → users.id ON DELETE CASCADE` | Owner of the todo |
| `action` | `TEXT` | `NOT NULL` | Event type (`created`, `status_changed`, `priority_changed`, `updated`, `deleted`) |
| `details` | `TEXT` | nullable | Human-readable summary generated in PL/pgSQL |
| `old_data` | `JSONB` | nullable | Full `to_jsonb(OLD)` snapshot on `UPDATE` / `DELETE` |
| `new_data` | `JSONB` | nullable | Full `to_jsonb(NEW)` snapshot on `INSERT` / `UPDATE` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Event timestamp |

---

## 3. Indexes

Beyond implicit primary-key and `UNIQUE` indexes (`users.email`, `users.username`, `sessions.token`), the schema defines **10 custom indexes**:

| Index Name | Table | Type | Columns / Definition | Purpose |
| --- | --- | --- | --- | --- |
| `sessions_userId_idx` | `sessions` | B-tree | `(user_id)` | Fast session lookups & invalidation by user |
| `accounts_userId_idx` | `accounts` | B-tree | `(user_id)` | Fast linked-provider lookups per user |
| `verifications_identifier_idx` | `verifications` | B-tree | `(identifier)` | OTP / verification token lookups |
| `idx_users_todos_user_status` | `users_todos` | Composite B-tree | `(user_id, status)` | Filtered task board & status counts per user |
| `idx_users_todos_priority` | `users_todos` | B-tree | `(priority)` | Priority filtering & grouping |
| `idx_users_todos_due_date` | `users_todos` | B-tree | `(due_date)` | Overdue item scans & alerts |
| `idx_users_todos_created_at` | `users_todos` | B-tree | `(created_at DESC)` in SQL | Recency ordering |
| `idx_users_todos_tags_gin` | `users_todos` | **GIN** | `USING GIN (tags)` | Native `TEXT[]` array indexing *(defined in `neon_helpers.sql` only)* |
| `idx_todo_activity_logs_user_id` | `todo_activity_logs` | Composite B-tree | `(user_id, created_at DESC)` in SQL | Per-user activity timeline feed |
| `idx_todo_activity_logs_todo_id` | `todo_activity_logs` | B-tree | `(todo_id)` | Fast `activity_count` aggregation per todo |

---

## 4. Triggers & Trigger Functions

The database enforces data integrity, business rules, state transitions, and auditing automatically regardless of whether a write comes from Drizzle, a stored function, or raw SQL.

| Trigger | Table | Timing / Event | Trigger Function | Behavior |
| --- | --- | --- | --- | --- |
| `trg_users_updated_at` | `users` | `BEFORE UPDATE` | `update_updated_at_column()` | Sets `NEW.updated_at = NOW()` |
| `trg_sessions_updated_at` | `sessions` | `BEFORE UPDATE` | `update_updated_at_column()` | Sets `NEW.updated_at = NOW()` |
| `trg_accounts_updated_at` | `accounts` | `BEFORE UPDATE` | `update_updated_at_column()` | Sets `NEW.updated_at = NOW()` |
| `trg_verifications_updated_at` | `verifications` | `BEFORE UPDATE` | `update_updated_at_column()` | Sets `NEW.updated_at = NOW()` |
| `trg_users_todos_updated_at` | `users_todos` | `BEFORE UPDATE` | `update_updated_at_column()` | Sets `NEW.updated_at = NOW()` |
| `trg_users_normalize_credentials` | `users` | `BEFORE INSERT OR UPDATE` | `normalize_user_credentials()` | Applies `LOWER(TRIM(...))` to `email` and `username` |
| `trg_users_todos_sanitize` | `users_todos` | `BEFORE INSERT OR UPDATE` | `sanitize_todo_input()` | Trims `todos_title` & `todos_desc`; rejects blank/empty/null titles with `ERRCODE '23514'` (`check_violation`) |
| `trg_users_todos_status_transition` | `users_todos` | `BEFORE INSERT OR UPDATE` | `handle_todo_status_transitions()` | State-machine rule: sets `completed_at = NOW()` when entering `'completed'` (if null); clears `completed_at = NULL` when leaving `'completed'` |
| `trg_prevent_archived_todo_mutation` | `users_todos` | `BEFORE UPDATE` | `prevent_archived_todo_mutation()` | Blocks changes to `todos_title`, `todos_desc` (`IS DISTINCT FROM`), or `priority` while both old & new status are `'archived'` (`ERRCODE '22000'`); forces unarchiving first |
| `trg_users_todos_audit` | `users_todos` | `AFTER INSERT OR UPDATE OR DELETE` | `audit_todo_activity()` | Captures `action`, human-readable `details`, and full `JSONB` `old_data`/`new_data` snapshots into `todo_activity_logs` |

---

## 5. Views

### Auth & User Views

| View | Source | Description | Key SQL Features |
| --- | --- | --- | --- |
| `user_view` | `views-schema.ts` | Drizzle-tracked projection of `users` | `pgView` definition |
| `user_summary_view` | `neon_helpers.sql` | One row per user with `active_sessions_count`, `total_todos_count`, and `linked_providers` | 3 `LEFT JOIN` aggregated subqueries, `COALESCE`, `ARRAY_AGG(DISTINCT provider_id)` |
| `active_sessions_view` | `neon_helpers.sql` | Non-expired sessions joined with user identity and `hours_until_expiration` | `WHERE expires_at > NOW()`, `EXTRACT(EPOCH FROM ...)` |
| `users_todos_view` | `views-schema.ts` & `neon_helpers.sql` | Basic joined listing of todos with owner name/email/username | `INNER JOIN users` |
| `banned_users_view` | `neon_helpers.sql` | All banned users with computed `ban_status` (`Permanent`, `Temporary`, `Expired`) | `CASE` expression on `ban_expires` vs `NOW()` |

### Todo & Audit Views

| View | Source | Description | Key SQL Features |
| --- | --- | --- | --- |
| `todo_summary_view` | `neon_helpers.sql` | Enriched todo rows with owner info, `is_overdue`, `days_until_due`, and `activity_count` | `CASE` overdue logic, epoch math, `LEFT JOIN` count subquery |
| `todo_analytics_view` | `neon_helpers.sql` | Per-user rollup of status counts, overdue count, `completion_rate` (%), priority counts, and `last_todo_activity` | `COUNT(*) FILTER (WHERE ...)`, safe zero-division handling, `ROUND(..., 1)` |
| `todo_activity_stream_view` | `neon_helpers.sql` | Reverse-chronological audit log feed with user info and resolved `todo_title` | `LEFT JOIN users_todos` + `COALESCE(t.todos_title, l.old_data->>'todos_title', 'Untitled')` so deleted todos keep their title |

---

## 6. Stored Functions

### User & Session Management (7 functions)

| Function | Language / Volatility | Returns | Behavior |
| --- | --- | --- | --- |
| `show_most_recent_user()` | `plpgsql` | `users.username%TYPE` | Returns the username of the most recently created user |
| `search_users(p_query, p_limit, p_offset)` | `sql` / `STABLE` | `TABLE(...)` | Paginated case-insensitive `ILIKE` search across `name`, `username`, and `email` |
| `get_user_by_identifier(p_identifier)` | `sql` / `STABLE` | `TABLE(...)` | Normalized lookup matching either `email` or `username` |
| `get_user_stats(p_user_id)` | `plpgsql` / `STABLE` | `JSONB` | Single-roundtrip JSONB object with user info, active sessions, total todos, and `jsonb_agg(DISTINCT provider_id)` |
| `cleanup_expired_sessions()` | `plpgsql` | `INTEGER` | Deletes expired rows from `sessions` and `verifications`; returns deleted session count via `GET DIAGNOSTICS ... ROW_COUNT` |
| `ban_user(p_user_id, p_reason, p_hours)` | `plpgsql` | `VOID` | Marks user banned (permanent if `p_hours IS NULL`, else temporary via `INTERVAL`) and immediately deletes all active `sessions` |
| `unban_user(p_user_id)` | `plpgsql` | `VOID` | Clears `banned`, `ban_reason`, and `ban_expires` |

### Todo Workflows & Analytics (6 functions)

| Function | Language / Volatility | Returns | Behavior |
| --- | --- | --- | --- |
| `create_todo(p_user_id, p_title, p_desc, p_priority, p_due_date, p_tags)` | `plpgsql` | `SETOF users_todos` | Inserts a `'pending'` todo and returns the inserted row (runs sanitize & audit triggers) |
| `toggle_todo_status(p_todo_id, p_user_id)` | `plpgsql` | `SETOF users_todos` | Atomic ownership-checked flip between `'completed'` and `'pending'`; raises `P0002` if missing/unauthorized |
| `search_todos(p_user_id, p_query, p_status, p_priority, p_tag, p_limit, p_offset)` | `sql` / `STABLE` | `TABLE(...)` | Multi-filter query (`ILIKE`, enum filters, `p_tag = ANY(t.tags)`), computed `is_overdue`/`days_until_due`/`activity_count`, sorted incomplete-first then priority (`urgent` → `low`) then newest |
| `batch_update_todo_status(p_todo_ids UUID[], p_user_id, p_new_status)` | `plpgsql` | `INT` | Bulk status update using Postgres `UUID[]` array parameter (`id = ANY(p_todo_ids)`); returns `ROW_COUNT` |
| `archive_completed_todos(p_user_id, p_days_old)` | `plpgsql` | `INT` | Bulk archives completed todos older than `p_days_old` days (or all if `<= 0`); returns `ROW_COUNT` |
| `get_user_todo_dashboard(p_user_id)` | `plpgsql` / `STABLE` | `JSONB` | Composes `todo_analytics_view`, the 10 latest rows from `todo_activity_stream_view`, and up to 5 overdue todos into one `JSONB` payload |

---

## 7. API & TypeScript Wrapper Mapping

### `/api/db` (`app/api/routes/postgres.route.ts` → `database/neon-queries.ts`)

| Endpoint | Wrapper Function | PostgreSQL Object |
| --- | --- | --- |
| `GET /api/db/recent-user` | `getMostRecentUser()` | `show_most_recent_user()` |
| `GET /api/db/search-users` | `searchUsers()` | `search_users()` |
| `GET /api/db/user-by-identifier` | `getUserByIdentifier()` | `get_user_by_identifier()` |
| `GET /api/db/user-stats/:userId` | `getUserStats()` | `get_user_stats()` |
| `POST /api/db/cleanup-sessions` | `cleanupExpiredSessions()` | `cleanup_expired_sessions()` |
| `POST /api/db/ban-user` | `banUser()` | `ban_user()` |
| `POST /api/db/unban-user` | `unbanUser()` | `unban_user()` |
| `GET /api/db/views/summary` | `getUserSummaries()` | `user_summary_view` |
| `GET /api/db/views/active-sessions` | `getActiveSessionsView()` | `active_sessions_view` |
| `GET /api/db/views/todos` | `getUsersTodosView()` | `users_todos_view` |
| `GET /api/db/views/banned` | `getBannedUsersView()` | `banned_users_view` |

### `/api/todos` (`app/api/routes/todos.route.ts` → `database/todo-queries.ts`)

| Endpoint | Wrapper Function | PostgreSQL Object(s) |
| --- | --- | --- |
| `GET /api/todos/dashboard` | `getUserTodoDashboard()` | `get_user_todo_dashboard()` → `todo_analytics_view`, `todo_activity_stream_view` |
| `GET /api/todos` | `searchTodosList()` | `search_todos()` |
| `GET /api/todos/view/summary` | `getTodoSummaryView()` | `todo_summary_view` |
| `GET /api/todos/view/activity` | `getTodoActivityStream()` | `todo_activity_stream_view` |
| `POST /api/todos` | `createTodoItem()` | `create_todo()` + sanitize, status-transition & audit triggers |
| `PATCH /api/todos/:id/toggle` | `toggleTodoStatusItem()` | `toggle_todo_status()` + status-transition & audit triggers |
| `PATCH /api/todos/:id` | `updateTodoItem()` | Parameterized `UPDATE` + `updated_at`, archive-lock, sanitize, status-transition & audit triggers |
| `DELETE /api/todos/:id` | `deleteTodoItem()` | `DELETE` + `trg_users_todos_audit` (`DELETE` JSONB snapshot) |
| `POST /api/todos/batch-status` | `batchUpdateTodoStatus()` | `batch_update_todo_status()` (`UUID[]` array) |
| `POST /api/todos/archive-completed` | `archiveCompletedTodos()` | `archive_completed_todos()` |

---

## 8. Commands

Run inside `my-app/`:

```bash
bun run db:apply-sql   # Apply neon_helpers.sql (enums, triggers, views, indexes, functions) to Neon
bun run db:generate    # Generate a Drizzle migration from database/schema/*
bun run db:migrate     # Apply Drizzle migrations
bun run db:push        # Push Drizzle schema changes directly to Neon
bun run db:seed        # Reset & seed sample users and todos (drizzle-seed)
bun run db:studio      # Open Drizzle Studio
```

---

## 9. Notable Implementation Details & Caveats

- **Dual source of truth:** Tables and `user_view` / `users_todos_view` live in Drizzle schema files, while all functions, triggers, `idx_users_todos_tags_gin`, and the other 6 views are defined only in `database/neon_helpers.sql` (run via `bun run db:apply-sql`).
- **GIN index & query operator:** `idx_users_todos_tags_gin` is a GIN index on `TEXT[]`, while `search_todos()` filters with `p_tag = ANY(t.tags)`. PostgreSQL GIN indexes accelerate array containment/overlap operators (`@>`, `<@`, `&&`), so switching the filter to `t.tags @> ARRAY[p_tag]` is needed if you want the planner to leverage the GIN index directly.
- **Minor schema vs. SQL drift:**
  - `users_todos.id` uses `gen_random_uuid()` in `app-schema.ts` vs. `uuidv7()` in the initial migration SQL.
  - `idx_users_todos_created_at` and `idx_todo_activity_logs_user_id` specify `DESC` in `neon_helpers.sql` vs. default `ASC` in `app-schema.ts`.
  - The `action` comment on `todo_activity_logs` lists `'archived'`, while `audit_todo_activity()` records `'status_changed'` for status transitions including archiving.
  - `todo_activity_logs` intentionally drops its FK to `users_todos` in `neon_helpers.sql` so deletion snapshots remain intact.
- **Drizzle `1.0.0-rc.6` raw query typing:** `database/drizzle.ts` exports `extractRows()` to safely read `.rows` across `NeonRawExecuteResult`'s single/array union type.
