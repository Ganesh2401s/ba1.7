import { pgEnum } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", [
  "admin",
  "moderator",
  "user",
  "guest",
]);

export const todoPriorityEnum = pgEnum("todo_priority", [
  "low",
  "medium",
  "high",
  "urgent",
]);

export const todoStatusEnum = pgEnum("todo_status", [
  "pending",
  "in_progress",
  "completed",
  "archived",
]);
