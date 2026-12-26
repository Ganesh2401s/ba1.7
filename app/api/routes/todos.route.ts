import { Hono } from "hono";
import { describeRoute } from "hono-openapi";
import { auth } from "@/lib/auth";
import { db, extractRows } from "@/database/drizzle";
import { sql } from "drizzle-orm";
import {
  createTodoItem,
  toggleTodoStatusItem,
  searchTodosList,
  updateTodoItem,
  deleteTodoItem,
  batchUpdateTodoStatus,
  archiveCompletedTodos,
  getUserTodoDashboard,
  getTodoSummaryView,
  getTodoActivityStream,
  TodoPriority,
  TodoStatus,
} from "@/database/todo-queries";

// Helper to get effective user ID (session user or demo guest user)
async function getEffectiveUserId(c: any): Promise<string> {
  const sessionUser = c.get("user") as typeof auth.$Infer.Session.user | null;
  if (sessionUser?.id) {
    return sessionUser.id;
  }

  // Check custom header if provided
  const headerUserId = c.req.header("x-demo-user-id");
  if (headerUserId) {
    return headerUserId;
  }

  // Ensure a demo user exists so guest visitors can test without signing in
  const demoEmail = "demo.guest@neon.postgres.local";
  const existing = await db.execute(
    sql`SELECT id FROM users WHERE email = ${demoEmail} LIMIT 1`
  );
  const existingRows = extractRows<{ id: string }>(existing);

  if (existingRows.length > 0) {
    return existingRows[0].id;
  }

  const created = await db.execute(sql`
    INSERT INTO users (name, email, role, email_verified, username, display_username)
    VALUES ('Neon Postgres Explorer', ${demoEmail}, 'user', true, 'postgres_guest', 'Postgres Explorer')
    RETURNING id;
  `);

  return extractRows<{ id: string }>(created)[0].id;
}

export const todosRoutes = new Hono<{
  Variables: {
    user: typeof auth.$Infer.Session.user | null;
    session: typeof auth.$Infer.Session.session | null;
  };
}>()
  // 1. Get Dashboard Analytics (PostgreSQL JSONB function)
  .get(
    "/dashboard",
    describeRoute({
      tags: ["Postgres Todos"],
      summary: "Get User Todo Dashboard",
      description:
        "Calls PostgreSQL function get_user_todo_dashboard() returning metrics, activities, and overdue items in JSONB",
    }),
    async (c) => {
      try {
        const userId = await getEffectiveUserId(c);
        const dashboard = await getUserTodoDashboard(userId);
        return c.json({
          success: true,
          postgresFeature: "Stored Function: get_user_todo_dashboard()",
          userId,
          data: dashboard,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 2. Search & List Todos (PostgreSQL function search_todos() + GIN index)
  .get(
    "/",
    describeRoute({
      tags: ["Postgres Todos"],
      summary: "Search and List Todos",
      description:
        "Executes PostgreSQL search_todos() function with ILIKE, enum matching, GIN tag array containment, and computed fields",
    }),
    async (c) => {
      try {
        const userId = await getEffectiveUserId(c);
        const q = c.req.query("q") ?? "";
        const status = c.req.query("status") ?? "all";
        const priority = c.req.query("priority") ?? "all";
        const tag = c.req.query("tag") ?? "";
        const limit = Number(c.req.query("limit") ?? 50);
        const offset = Number(c.req.query("offset") ?? 0);

        const todos = await searchTodosList({
          userId,
          query: q,
          status,
          priority,
          tag,
          limit,
          offset,
        });

        return c.json({
          success: true,
          postgresFeature:
            "Stored Function: search_todos() + GIN Array Index (tags) + Dynamic Computed Columns",
          count: todos.length,
          data: todos,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 3. Query PostgreSQL View: todo_summary_view
  .get(
    "/view/summary",
    describeRoute({
      tags: ["Postgres Todos"],
      summary: "Get Todo Summary View",
      description: "Direct SELECT on PostgreSQL VIEW todo_summary_view",
    }),
    async (c) => {
      try {
        const userId = await getEffectiveUserId(c);
        const limit = Number(c.req.query("limit") ?? 50);
        const todos = await getTodoSummaryView(userId, limit);
        return c.json({
          success: true,
          postgresFeature: "PostgreSQL View: todo_summary_view",
          count: todos.length,
          data: todos,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 4. Query PostgreSQL View: todo_activity_stream_view (Audit trail from triggers)
  .get(
    "/view/activity",
    describeRoute({
      tags: ["Postgres Todos"],
      summary: "Get Todo Activity Stream",
      description:
        "Queries PostgreSQL VIEW todo_activity_stream_view generated automatically by PostgreSQL trigger trg_users_todos_audit",
    }),
    async (c) => {
      try {
        const userId = await getEffectiveUserId(c);
        const limit = Number(c.req.query("limit") ?? 30);
        const activities = await getTodoActivityStream(userId, limit);
        return c.json({
          success: true,
          postgresFeature:
            "PostgreSQL View: todo_activity_stream_view (Powered by Trigger trg_users_todos_audit)",
          count: activities.length,
          data: activities,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 5. Create Todo (Stored function create_todo() + sanitize & audit triggers)
  .post(
    "/",
    describeRoute({
      tags: ["Postgres Todos"],
      summary: "Create Todo",
      description:
        "Executes create_todo() function, guarded by sanitize trigger and audited by trg_users_todos_audit",
    }),
    async (c) => {
      try {
        const userId = await getEffectiveUserId(c);
        const body = (await c.req.json()) as Record<string, any>;

        if (!body.title || typeof body.title !== "string" || !body.title.trim()) {
          return c.json(
            { success: false, error: "Title is required and cannot be blank" },
            400
          );
        }

        const todo = await createTodoItem({
          userId,
          title: body.title,
          description: body.description ?? null,
          priority: (body.priority as TodoPriority) ?? "medium",
          dueDate: body.dueDate ?? null,
          tags: Array.isArray(body.tags) ? body.tags : [],
        });

        return c.json({
          success: true,
          postgresFeature:
            "Function: create_todo() + Triggers: trg_users_todos_sanitize & trg_users_todos_audit",
          data: todo,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 6. Toggle Todo Status (Atomic state flip in PL/pgSQL function + completed_at trigger)
  .patch(
    "/:id/toggle",
    describeRoute({
      tags: ["Postgres Todos"],
      summary: "Toggle Todo Status",
      description:
        "Calls toggle_todo_status() function. Status transition trigger manages completed_at timestamp.",
    }),
    async (c) => {
      try {
        const userId = await getEffectiveUserId(c);
        const id = c.req.param("id");

        const updated = await toggleTodoStatusItem(id, userId);

        return c.json({
          success: true,
          postgresFeature:
            "Function: toggle_todo_status() + Trigger: trg_users_todos_status_transition",
          data: updated,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 7. Update Todo Details
  .patch(
    "/:id",
    describeRoute({
      tags: ["Postgres Todos"],
      summary: "Update Todo Details",
      description:
        "Updates title, desc, priority, dueDate, status, tags. Triggers enforce sanitize, updated_at, and audit trail.",
    }),
    async (c) => {
      try {
        const userId = await getEffectiveUserId(c);
        const id = c.req.param("id");
        const body = (await c.req.json()) as Record<string, any>;

        const updated = await updateTodoItem(id, userId, {
          title: body.title,
          description: body.description,
          status: body.status as TodoStatus,
          priority: body.priority as TodoPriority,
          dueDate: body.dueDate,
          tags: body.tags,
        });

        if (!updated) {
          return c.json(
            { success: false, error: "Todo not found or not modified" },
            404
          );
        }

        return c.json({
          success: true,
          postgresFeature:
            "Trigger: trg_users_todos_updated_at + trg_prevent_archived_todo_mutation + Audit Diff Trigger",
          data: updated,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 8. Delete Todo
  .delete(
    "/:id",
    describeRoute({
      tags: ["Postgres Todos"],
      summary: "Delete Todo",
      description:
        "Deletes todo and automatically fires AFTER DELETE trigger to archive deleted snapshot into audit log",
    }),
    async (c) => {
      try {
        const userId = await getEffectiveUserId(c);
        const id = c.req.param("id");

        const deleted = await deleteTodoItem(id, userId);
        if (!deleted) {
          return c.json({ success: false, error: "Todo not found" }, 404);
        }

        return c.json({
          success: true,
          postgresFeature: "Trigger: trg_users_todos_audit (DELETE snapshot in JSONB)",
          message: "Todo deleted successfully",
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 9. Batch Update Todo Status (Postgres Array parameter handling)
  .post(
    "/batch-status",
    describeRoute({
      tags: ["Postgres Todos"],
      summary: "Batch Update Status",
      description:
        "Calls batch_update_todo_status() with Postgres array of UUIDs (ANY operator)",
    }),
    async (c) => {
      try {
        const userId = await getEffectiveUserId(c);
        const body = (await c.req.json()) as Record<string, any>;
        const { ids, status } = body;

        if (!Array.isArray(ids) || ids.length === 0 || !status) {
          return c.json(
            { success: false, error: "ids array and status are required" },
            400
          );
        }

        const count = await batchUpdateTodoStatus(ids, userId, status as TodoStatus);
        return c.json({
          success: true,
          postgresFeature: "Stored Function: batch_update_todo_status() (UUID[] ANY())",
          updatedCount: count,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 10. Archive Completed Todos
  .post(
    "/archive-completed",
    describeRoute({
      tags: ["Postgres Todos"],
      summary: "Archive Completed Todos",
      description:
        "Calls archive_completed_todos() function to bulk move completed tasks to archived state",
    }),
    async (c) => {
      try {
        const userId = await getEffectiveUserId(c);
        const body = (await c.req.json().catch(() => ({}))) as Record<string, any>;
        const daysOld = Number(body.daysOld ?? 0);

        const count = await archiveCompletedTodos(userId, daysOld);
        return c.json({
          success: true,
          postgresFeature: "Stored Function: archive_completed_todos()",
          archivedCount: count,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  );
