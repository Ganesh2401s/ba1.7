import { defineRelationsPart, sql } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth-schema";
import { todoPriorityEnum, todoStatusEnum } from "./enums";

export const usersTodos = pgTable(
  "users_todos",
  {
    id: uuid("id").default(sql`gen_random_uuid()`).primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    todosTitle: text("todos_title").notNull(),
    todosDesc: text("todos_desc"),
    status: todoStatusEnum("status").default("pending").notNull(),
    priority: todoPriorityEnum("priority").default("medium").notNull(),
    dueDate: timestamp("due_date", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    tags: text("tags").array().default(sql`'{}'::text[]`).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("idx_users_todos_user_status").on(table.userId, table.status),
    index("idx_users_todos_priority").on(table.priority),
    index("idx_users_todos_due_date").on(table.dueDate),
    index("idx_users_todos_created_at").on(table.createdAt),
  ],
);

export const todoActivityLogs = pgTable(
  "todo_activity_logs",
  {
    id: uuid("id").default(sql`gen_random_uuid()`).primaryKey(),
    todoId: uuid("todo_id"),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    details: text("details"),
    oldData: jsonb("old_data").$type<Record<string, unknown>>(),
    newData: jsonb("new_data").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("idx_todo_activity_logs_user_id").on(table.userId, table.createdAt),
    index("idx_todo_activity_logs_todo_id").on(table.todoId),
  ],
);

export const appRelations = defineRelationsPart(
  { users, usersTodos, todoActivityLogs },
  (r) => ({
    usersTodos: {
      user: r.one.users({
        from: r.usersTodos.userId,
        to: r.users.id,
      }),
      activityLogs: r.many.todoActivityLogs({
        from: r.usersTodos.id,
        to: r.todoActivityLogs.todoId,
      }),
    },
    todoActivityLogs: {
      user: r.one.users({
        from: r.todoActivityLogs.userId,
        to: r.users.id,
      }),
      todo: r.one.usersTodos({
        from: r.todoActivityLogs.todoId,
        to: r.usersTodos.id,
      }),
    },
  }),
);