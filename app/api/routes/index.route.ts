import { Hono } from "hono";
import { demoRoutes } from "./demo.route";
import { postgresRoutes } from "./postgres.route";

export const app = new Hono()
  .route("/demo", demoRoutes)
  .route("/db", postgresRoutes);

export type AppType = typeof app;