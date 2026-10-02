import { Hono } from "hono";
import { describeRoute } from "hono-openapi";
import {
  getMostRecentUser,
  searchUsers,
  getUserByIdentifier,
  getUserStats,
  cleanupExpiredSessions,
  banUser,
  unbanUser,
  getUserSummaries,
  getActiveSessionsView,
  getUsersTodosView,
  getBannedUsersView,
} from "@/database/neon-queries";

export const postgresRoutes = new Hono()
  // 1. Most Recent User
  .get(
    "/recent-user",
    describeRoute({
      tags: ["Postgres Functions"],
      summary: "Get Most Recent User",
      description: "Calls the PostgreSQL function show_most_recent_user()",
    }),
    async (c) => {
      try {
        const username = await getMostRecentUser();
        return c.json({
          success: true,
          function: "show_most_recent_user()",
          recentUser: username,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 2. Search Users
  .get(
    "/search-users",
    describeRoute({
      tags: ["Postgres Functions"],
      summary: "Search Users",
      description:
        "Calls search_users(p_query, p_limit, p_offset) across name, username, and email",
    }),
    async (c) => {
      try {
        const q = c.req.query("q") ?? "";
        const limit = Number(c.req.query("limit") ?? 20);
        const offset = Number(c.req.query("offset") ?? 0);

        const users = await searchUsers(q, limit, offset);
        return c.json({
          success: true,
          function: "search_users()",
          query: q,
          count: users.length,
          data: users,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 3. User by Identifier (Email or Username)
  .get(
    "/user-by-identifier",
    describeRoute({
      tags: ["Postgres Functions"],
      summary: "Get User By Identifier",
      description: "Calls get_user_by_identifier(p_identifier) using email or username",
    }),
    async (c) => {
      try {
        const identifier = c.req.query("identifier");
        if (!identifier) {
          return c.json(
            { success: false, error: "Missing required query parameter: identifier" },
            400
          );
        }

        const user = await getUserByIdentifier(identifier);
        return c.json({
          success: true,
          function: "get_user_by_identifier()",
          data: user,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 4. User Stats (JSONB)
  .get(
    "/user-stats/:userId",
    describeRoute({
      tags: ["Postgres Functions"],
      summary: "Get User Stats",
      description:
        "Calls get_user_stats(p_user_id) to retrieve aggregated stats in JSONB format",
    }),
    async (c) => {
      try {
        const userId = c.req.param("userId");
        const stats = await getUserStats(userId);
        return c.json({
          success: true,
          function: "get_user_stats()",
          data: stats,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 5. Cleanup Expired Sessions
  .post(
    "/cleanup-sessions",
    describeRoute({
      tags: ["Postgres Functions"],
      summary: "Cleanup Expired Sessions",
      description: "Calls cleanup_expired_sessions() and returns deleted rows count",
    }),
    async (c) => {
      try {
        const deletedCount = await cleanupExpiredSessions();
        return c.json({
          success: true,
          function: "cleanup_expired_sessions()",
          deletedSessionsCount: deletedCount,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 6. Ban User
  .post(
    "/ban-user",
    describeRoute({
      tags: ["Postgres Functions"],
      summary: "Ban User",
      description: "Calls ban_user(p_user_id, p_reason, p_hours)",
    }),
    async (c) => {
      try {
        const body = await c.req.json<{
          userId: string;
          reason?: string;
          hours?: number;
        }>();

        if (!body.userId) {
          return c.json({ success: false, error: "Missing userId" }, 400);
        }

        await banUser(body.userId, body.reason, body.hours);
        return c.json({
          success: true,
          function: "ban_user()",
          message: `User ${body.userId} has been banned`,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 7. Unban User
  .post(
    "/unban-user",
    describeRoute({
      tags: ["Postgres Functions"],
      summary: "Unban User",
      description: "Calls unban_user(p_user_id)",
    }),
    async (c) => {
      try {
        const body = await c.req.json<{ userId: string }>();
        if (!body.userId) {
          return c.json({ success: false, error: "Missing userId" }, 400);
        }

        await unbanUser(body.userId);
        return c.json({
          success: true,
          function: "unban_user()",
          message: `User ${body.userId} has been unbanned`,
        });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 8. Views: User Summary
  .get(
    "/views/summary",
    describeRoute({
      tags: ["Postgres Views"],
      summary: "Query user_summary_view",
      description: "Fetches aggregated user summary from user_summary_view",
    }),
    async (c) => {
      try {
        const data = await getUserSummaries();
        return c.json({ success: true, view: "user_summary_view", data });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 9. Views: Active Sessions
  .get(
    "/views/active-sessions",
    describeRoute({
      tags: ["Postgres Views"],
      summary: "Query active_sessions_view",
      description: "Fetches active sessions joined with user info",
    }),
    async (c) => {
      try {
        const data = await getActiveSessionsView();
        return c.json({ success: true, view: "active_sessions_view", data });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 10. Views: Todos with User Info
  .get(
    "/views/todos",
    describeRoute({
      tags: ["Postgres Views"],
      summary: "Query users_todos_view",
      description: "Fetches todos joined with user identity",
    }),
    async (c) => {
      try {
        const data = await getUsersTodosView();
        return c.json({ success: true, view: "users_todos_view", data });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  )

  // 11. Views: Banned Users
  .get(
    "/views/banned",
    describeRoute({
      tags: ["Postgres Views"],
      summary: "Query banned_users_view",
      description: "Fetches all banned users with computed ban status",
    }),
    async (c) => {
      try {
        const data = await getBannedUsersView();
        return c.json({ success: true, view: "banned_users_view", data });
      } catch (error: any) {
        return c.json({ success: false, error: error.message }, 500);
      }
    }
  );
