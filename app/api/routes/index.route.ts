import { Hono } from "hono";
import { demoRoutes } from "./demo.route";
import { postgresRoutes } from "./postgres.route";
import { todosRoutes } from "./todos.route";

export const app = new Hono()
  .route("/demo", demoRoutes)
  .route("/db", postgresRoutes)
  .route("/todos", todosRoutes);

export type AppType = typeof app;