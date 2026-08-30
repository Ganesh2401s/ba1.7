import { Hono } from "hono";
import { describeRoute } from "hono-openapi";

export const demoRoutes = new Hono().get(
  "/",
  describeRoute({
    tags: ["Demo"],
    description: "Demo Endpoint",
    summary: "/demo",
  }),
  (c) => {
    return c.json({
      success: true,
      message: "Demo Api is working",
    });
  }
);
