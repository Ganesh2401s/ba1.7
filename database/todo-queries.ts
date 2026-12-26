import { sql } from "drizzle-orm";
import { db, extractRows } from "./drizzle";

export type TodoPriority = "low" | "medium" | "high" | "urgent";
export type TodoStatus = "pending" | "in_progress" | "completed" | "archived";

export interface TodoItem {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  status: TodoStatus;
  priority: TodoPriority;
  due_date: string | null;
  completed_at: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
  is_overdue?: boolean;
  days_until_due?: number | null;
  activity_count?: number;
  user_name?: string;
  user_email?: string;
  username?: string | null;
}

export interface TodoActivityLog {
  log_id: string;
  todo_id: string | null;
  user_id: string;
  user_name?: string;
  user_email?: string;
  action: string;
  details: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  created_at: string;
  todo_title?: string;
}

export interface TodoDashboardMetrics {
  total_todos: number;
  completed_count: number;
  pending_count: number;
  in_progress_count: number;
  archived_count: number;
  overdue_count: number;
  completion_rate: number;
  urgent_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
  last_todo_activity: string | null;
}

export interface TodoDashboardData {
  user_id: string;
  metrics: TodoDashboardMetrics;
  recent_activities: Array<{
    log_id: string;
    action: string;
    details: string;
    created_at: string;
    todo_title: string;
  }>;
  overdue_items: Array<{
    id: string;
    title: string;
    priority: TodoPriority;
    status: TodoStatus;
    due_date: string;
  }>;
}

/**
 * 1. Create a todo using PostgreSQL stored function `create_todo()`
 * Trigger `trg_users_todos_sanitize` automatically trims input.
 * Trigger `trg_users_todos_audit` automatically logs 'created' action with full JSON snapshot.
 */
export async function createTodoItem(params: {
  userId: string;
  title: string;
  description?: string | null;
  priority?: TodoPriority;
  dueDate?: string | null;
  tags?: string[];
}): Promise<TodoItem> {
  const {
    userId,
    title,
    description = null,
    priority = "medium",
    dueDate = null,
    tags = [],
  } = params;

  const result = await db.execute(sql`
    SELECT * FROM create_todo(
      ${userId}::uuid,
      ${title},
      ${description},
      ${priority}::todo_priority,
      ${dueDate ? sql`${dueDate}::timestamptz` : sql`NULL::timestamptz`},
      ${tags.length > 0 ? sql`ARRAY[${sql.join(tags.map((t) => sql`${t}`), sql`, `)}]::text[]` : sql`'{}'::text[]`}
    )
  `);

  const row = extractRows<any>(result)[0];
  return {
    id: row.id,
    user_id: row.user_id,
    title: row.todos_title,
    description: row.todos_desc,
    status: row.status,
    priority: row.priority,
    due_date: row.due_date,
    completed_at: row.completed_at,
    tags: row.tags ?? [],
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * 2. Toggle todo status using PostgreSQL stored function `toggle_todo_status()`
 * Trigger `trg_users_todos_status_transition` automatically sets/clears completed_at.
 * Trigger `trg_users_todos_audit` records old/new JSON states.
 */
export async function toggleTodoStatusItem(
  todoId: string,
  userId: string
): Promise<TodoItem> {
  const result = await db.execute(sql`
    SELECT * FROM toggle_todo_status(
      ${todoId}::uuid,
      ${userId}::uuid
    )
  `);

  const row = extractRows<any>(result)[0];
  return {
    id: row.id,
    user_id: row.user_id,
    title: row.todos_title,
    description: row.todos_desc,
    status: row.status,
    priority: row.priority,
    due_date: row.due_date,
    completed_at: row.completed_at,
    tags: row.tags ?? [],
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * 3. Search and filter todos using PostgreSQL function `search_todos()`
 * Utilizes case-insensitive ILIKE, enum matching, array containment (ANY),
 * and dynamic computed fields (is_overdue, days_until_due).
 */
export async function searchTodosList(params: {
  userId: string;
  query?: string;
  status?: string;
  priority?: string;
  tag?: string;
  limit?: number;
  offset?: number;
}): Promise<TodoItem[]> {
  const {
    userId,
    query = "",
    status = "all",
    priority = "all",
    tag = "",
    limit = 50,
    offset = 0,
  } = params;

  const result = await db.execute(sql`
    SELECT * FROM search_todos(
      ${userId}::uuid,
      ${query},
      ${status === "all" ? null : status},
      ${priority === "all" ? null : priority},
      ${tag === "" ? null : tag},
      ${limit},
      ${offset}
    )
  `);

  return extractRows<any>(result).map((row: any) => ({
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    due_date: row.due_date,
    completed_at: row.completed_at,
    tags: row.tags ?? [],
    created_at: row.created_at,
    updated_at: row.updated_at,
    is_overdue: Boolean(row.is_overdue),
    days_until_due: row.days_until_due !== null ? Number(row.days_until_due) : null,
    activity_count: Number(row.activity_count ?? 0),
  }));
}

/**
 * 4. Update todo details
 * Enforces `prevent_archived_todo_mutation` trigger.
 * Invokes `trg_users_todos_updated_at` and `audit_todo_activity`.
 */
export async function updateTodoItem(
  todoId: string,
  userId: string,
  data: {
    title?: string;
    description?: string | null;
    status?: TodoStatus;
    priority?: TodoPriority;
    dueDate?: string | null;
    tags?: string[];
  }
): Promise<TodoItem | null> {
  const sets = [];
  if (data.title !== undefined) sets.push(sql`todos_title = ${data.title}`);
  if (data.description !== undefined) sets.push(sql`todos_desc = ${data.description}`);
  if (data.status !== undefined) sets.push(sql`status = ${data.status}::todo_status`);
  if (data.priority !== undefined) sets.push(sql`priority = ${data.priority}::todo_priority`);
  if (data.dueDate !== undefined) {
    sets.push(
      data.dueDate
        ? sql`due_date = ${data.dueDate}::timestamptz`
        : sql`due_date = NULL`
    );
  }
  if (data.tags !== undefined) {
    sets.push(
      data.tags.length > 0
        ? sql`tags = ARRAY[${sql.join(data.tags.map((t) => sql`${t}`), sql`, `)}]::text[]`
        : sql`tags = '{}'::text[]`
    );
  }

  if (sets.length === 0) return null;

  const result = await db.execute(sql`
    UPDATE users_todos
    SET ${sql.join(sets, sql`, `)}
    WHERE id = ${todoId}::uuid AND user_id = ${userId}::uuid
    RETURNING *;
  `);

  const rows = extractRows<any>(result);
  if (!rows[0]) return null;
  const row = rows[0];
  return {
    id: row.id,
    user_id: row.user_id,
    title: row.todos_title,
    description: row.todos_desc,
    status: row.status,
    priority: row.priority,
    due_date: row.due_date,
    completed_at: row.completed_at,
    tags: row.tags ?? [],
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * 5. Delete todo
 * Automatically invokes `trg_users_todos_audit` which records snapshot of deleted item.
 */
export async function deleteTodoItem(
  todoId: string,
  userId: string
): Promise<boolean> {
  const result = await db.execute(sql`
    DELETE FROM users_todos
    WHERE id = ${todoId}::uuid AND user_id = ${userId}::uuid
    RETURNING id;
  `);
  return extractRows(result).length > 0;
}

/**
 * 6. Bulk / Batch update todo status using stored function `batch_update_todo_status()`
 */
export async function batchUpdateTodoStatus(
  todoIds: string[],
  userId: string,
  newStatus: TodoStatus
): Promise<number> {
  if (todoIds.length === 0) return 0;

  const result = await db.execute(sql`
    SELECT batch_update_todo_status(
      ARRAY[${sql.join(todoIds.map((id) => sql`${id}::uuid`), sql`, `)}]::uuid[],
      ${userId}::uuid,
      ${newStatus}::todo_status
    ) AS count;
  `);

  const row = extractRows<any>(result)[0];
  return Number(row?.count ?? 0);
}

/**
 * 7. Archive completed todos using stored function `archive_completed_todos()`
 */
export async function archiveCompletedTodos(
  userId: string,
  daysOld: number = 0
): Promise<number> {
  const result = await db.execute(sql`
    SELECT archive_completed_todos(
      ${userId}::uuid,
      ${daysOld}
    ) AS count;
  `);

  const row = extractRows<any>(result)[0];
  return Number(row?.count ?? 0);
}

/**
 * 8. Fetch user dashboard analytics from PostgreSQL stored function `get_user_todo_dashboard()`
 * Returns combined JSONB containing metrics, recent activities, and overdue items.
 */
export async function getUserTodoDashboard(
  userId: string
): Promise<TodoDashboardData | null> {
  const result = await db.execute(sql`
    SELECT get_user_todo_dashboard(${userId}::uuid) AS dashboard;
  `);

  const row = extractRows<any>(result)[0];
  return (row?.dashboard as TodoDashboardData) ?? null;
}

/**
 * 9. Query `todo_summary_view` (Postgres View)
 */
export async function getTodoSummaryView(
  userId: string,
  limit: number = 50
): Promise<TodoItem[]> {
  const result = await db.execute(sql`
    SELECT * FROM todo_summary_view
    WHERE user_id = ${userId}::uuid
    ORDER BY created_at DESC
    LIMIT ${limit};
  `);

  return extractRows<any>(result).map((row: any) => ({
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    due_date: row.due_date,
    completed_at: row.completed_at,
    tags: row.tags ?? [],
    created_at: row.created_at,
    updated_at: row.updated_at,
    is_overdue: Boolean(row.is_overdue),
    days_until_due: row.days_until_due !== null ? Number(row.days_until_due) : null,
    activity_count: Number(row.activity_count ?? 0),
    user_name: row.user_name,
    user_email: row.user_email,
    username: row.username,
  }));
}

/**
 * 10. Query `todo_activity_stream_view` (Postgres View over Audit Log)
 */
export async function getTodoActivityStream(
  userId: string,
  limit: number = 20
): Promise<TodoActivityLog[]> {
  const result = await db.execute(sql`
    SELECT * FROM todo_activity_stream_view
    WHERE user_id = ${userId}::uuid
    LIMIT ${limit};
  `);

  return extractRows<any>(result).map((row: any) => ({
    log_id: row.log_id,
    todo_id: row.todo_id,
    user_id: row.user_id,
    user_name: row.user_name,
    user_email: row.user_email,
    action: row.action,
    details: row.details,
    old_data: row.old_data,
    new_data: row.new_data,
    created_at: row.created_at,
    todo_title: row.todo_title,
  }));
}
