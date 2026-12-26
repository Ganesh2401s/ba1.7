import { sql } from "drizzle-orm";
import { db, extractRows } from "./drizzle";

/**
 * TypeScript wrappers to call the Neon PostgreSQL functions and views.
 */

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  username: string | null;
  display_username: string | null;
  role: string | null;
  is_premium_user: boolean;
  email_verified: boolean;
  banned: boolean | null;
  ban_reason: string | null;
  ban_expires: string | null;
  created_at: string;
  updated_at: string;
  last_login_method: string | null;
  active_sessions_count: number;
  total_todos_count: number;
  linked_providers: string[];
}

export interface UserSearchResult {
  id: string;
  name: string;
  email: string;
  username: string | null;
  role: string | null;
  is_premium_user: boolean;
  created_at: string;
}

export interface UserStatsResult {
  user_id: string;
  name: string;
  email: string;
  username: string | null;
  role: string | null;
  is_premium_user: boolean;
  banned: boolean | null;
  active_sessions_count: number;
  total_todos_count: number;
  linked_providers: string[];
}

/**
 * 1. Fetch most recent username
 */
export async function getMostRecentUser(): Promise<string | null> {
  const result = await db.execute(sql`SELECT show_most_recent_user() AS recent_user`);
  const row = extractRows<{ recent_user?: string }>(result)[0];
  return row?.recent_user ?? null;
}

/**
 * 2. Search users by query (matches name, username, or email)
 */
export async function searchUsers(
  query: string = "",
  limit: number = 20,
  offset: number = 0
): Promise<UserSearchResult[]> {
  const result = await db.execute(
    sql`SELECT * FROM search_users(${query}, ${limit}, ${offset})`
  );
  return extractRows<UserSearchResult>(result);
}

/**
 * 3. Find a user by either email or username
 */
export async function getUserByIdentifier(identifier: string) {
  const result = await db.execute(
    sql`SELECT * FROM get_user_by_identifier(${identifier})`
  );
  return extractRows(result)[0] ?? null;
}

/**
 * 4. Get comprehensive user statistics in JSON
 */
export async function getUserStats(userId: string): Promise<UserStatsResult | null> {
  const result = await db.execute(
    sql`SELECT get_user_stats(${userId}::uuid) AS stats`
  );
  const row = extractRows<{ stats?: UserStatsResult }>(result)[0];
  return row?.stats ?? null;
}

/**
 * 5. Cleanup expired sessions and verifications
 */
export async function cleanupExpiredSessions(): Promise<number> {
  const result = await db.execute(sql`SELECT cleanup_expired_sessions() AS count`);
  const row = extractRows<{ count: number }>(result)[0];
  return row?.count ?? 0;
}

/**
 * 6. Ban a user (optional expiration in hours)
 */
export async function banUser(
  userId: string,
  reason: string = "Administrative ban",
  durationHours?: number
) {
  await db.execute(
    sql`SELECT ban_user(${userId}::uuid, ${reason}, ${durationHours ?? null})`
  );
}

/**
 * 7. Unban a user
 */
export async function unbanUser(userId: string) {
  await db.execute(sql`SELECT unban_user(${userId}::uuid)`);
}

/**
 * 8. Views
 */
export async function getUserSummaries(): Promise<UserSummary[]> {
  const result = await db.execute(sql`SELECT * FROM user_summary_view`);
  return extractRows<UserSummary>(result);
}

export async function getActiveSessionsView() {
  const result = await db.execute(sql`SELECT * FROM active_sessions_view`);
  return extractRows(result);
}

export async function getUsersTodosView() {
  const result = await db.execute(sql`SELECT * FROM users_todos_view`);
  return extractRows(result);
}

export async function getBannedUsersView() {
  const result = await db.execute(sql`SELECT * FROM banned_users_view`);
  return extractRows(result);
}
