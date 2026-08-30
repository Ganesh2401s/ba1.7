import { defineRelations, sql } from "drizzle-orm";
import { pgTable, text, uuid } from "drizzle-orm/pg-core";
import { users } from "./auth-schema";

export const usersTodos = pgTable('users_todos', {
    id: uuid("id")
        .default(sql`pg_catalog.gen_random_uuid()`)
        .primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    todosTitle: text("todos_title").notNull(),
    todosDesc: text("todos_desc"), 
})

export const appRelations = defineRelations({users, usersTodos}, (r) => ({
    usersTodos: {
        users: r.one.users({
            from: r.usersTodos.userId,
            to: r.users.id,
        })
    }, 
    users: {
        usersTodos: r.many.usersTodos({
            from: r.users.id,
            to: r.usersTodos.userId
        })
    }
}))