import { pgView } from "drizzle-orm/pg-core";
import { eq } from "drizzle-orm";
import { users } from "./auth-schema";
import { usersTodos } from "./app-schema";
export * from "./enums";

// 2. PostgreSQL Views (tracked by Drizzle db:push)
export const userView = pgView("user_view").as((qb) =>
  qb.select().from(users)
);

export const usersTodosView = pgView("users_todos_view").as((qb) =>
  qb
    .select({
      todoId: usersTodos.id,
      todosTitle: usersTodos.todosTitle,
      todosDesc: usersTodos.todosDesc,
      userId: users.id,
      userName: users.name,
      userEmail: users.email,
      username: users.username,
    })
    .from(usersTodos)
    .innerJoin(users, eq(usersTodos.userId, users.id))
);
