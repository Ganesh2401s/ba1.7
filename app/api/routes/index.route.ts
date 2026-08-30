import { Hono } from "hono";
import { demoRoutes } from "./demo.route";

export const app = new Hono()
    .route("/demo", demoRoutes);
    
export type AppType = typeof app;    