import { defineRelations, sql } from "drizzle-orm";
import { pgTable, text, uuid, timestamp, jsonb, index } from "drizzle-orm/pg-core";
import { users } from "./auth-schema";
import { todoPriorityEnum, todoStatusEnum } from "./enums";

export const usersTodos = pgTable("users_todos", {
  id: uuid("id")
    .default(sql`gen_random_uuid()`)
    .primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  todosTitle: text("todos_title").notNull(),
  todosDesc: text("todos_desc"),
  status: todoStatusEnum("status").notNull().default("pending"),
  priority: todoPriorityEnum("priority").notNull().default("medium"),
  dueDate: timestamp("due_date", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  tags: text("tags")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
}, (table) => [
  index("idx_users_todos_user_status").on(table.userId, table.status),
  index("idx_users_todos_priority").on(table.priority),
  index("idx_users_todos_due_date").on(table.dueDate),
  index("idx_users_todos_created_at").on(table.createdAt),
]);

export const todoActivityLogs = pgTable("todo_activity_logs", {
  id: uuid("id")
    .default(sql`gen_random_uuid()`)
    .primaryKey(),
  todoId: uuid("todo_id"),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  action: text("action").notNull(),
  details: text("details"),
  oldData: jsonb("old_data"),
  newData: jsonb("new_data"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
}, (table) => [
  index("idx_todo_activity_logs_user_id").on(table.userId, table.createdAt),
  index("idx_todo_activity_logs_todo_id").on(table.todoId),
]);

export const appRelations = defineRelations(
  { users, usersTodos, todoActivityLogs },
  (r) => ({
    usersTodos: {
      users: r.one.users({
        from: r.usersTodos.userId,
        to: r.users.id,
      }),
      activityLogs: r.many.todoActivityLogs({
        from: r.usersTodos.id,
        to: r.todoActivityLogs.todoId,
      }),
    },
    todoActivityLogs: {
      todo: r.one.usersTodos({
        from: r.todoActivityLogs.todoId,
        to: r.usersTodos.id,
      }),
      user: r.one.users({
        from: r.todoActivityLogs.userId,
        to: r.users.id,
      }),
    },
    users: {
      usersTodos: r.many.usersTodos({
        from: r.users.id,
        to: r.usersTodos.userId,
      }),
      todoActivityLogs: r.many.todoActivityLogs({
        from: r.users.id,
        to: r.todoActivityLogs.userId,
      }),
    },
  })
);