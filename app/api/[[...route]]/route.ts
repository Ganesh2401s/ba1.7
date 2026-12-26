import { Hono } from "hono";
import { openAPIRouteHandler } from "hono-openapi";
import { auth } from "@/lib/auth";
import { cors } from "hono/cors";
import { Scalar } from "@scalar/hono-api-reference";
import { env } from "@/lib/env";
import { app } from "@/app/api/routes/index.route";


// Main Application instance
const main = new Hono<{
  Variables: {
    user: typeof auth.$Infer.Session.user | null;
    session: typeof auth.$Infer.Session.session | null;
  };
}>({ strict: false }).basePath("/api");

// [C-1] CORS: only allow explicitly listed origins (no wildcard reflection)
// Set ALLOWED_ORIGINS in your .env as a comma-separated list of domains.
const allowedOrigins = env.ALLOWED_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean);

main.use(
  "/auth/*",
  cors({
    origin: (origin) =>
      allowedOrigins.includes(origin) ? origin : null,
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["POST", "GET", "OPTIONS", "PUT", "PATCH", "DELETE"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
    credentials: true,
  }),
);

// Mounting the handler to Hono endpoint
main.on(["POST", "GET"], "/auth/*", async (c) => {
  return auth.handler(c.req.raw);
});

// UserSession Middleware
main.use("*", async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) {
    c.set("user", null);
    c.set("session", null);
    await next();
    return;
  }
  c.set("user", session.user);
  c.set("session", session.session);
  await next();
});

// OpenApi documentation Route Handler
const routes = main.get(
  "/openapi.json",
  openAPIRouteHandler(app, {
    documentation: {
      info: {
        title: "Hono",
        version: "1.0.0",
        description: "API for greeting users",
      },
      servers: [
        {
          url: "/api",
          description: "Base API Path",
        },
      ],
    },
  }),
)

// Scalar for building Api Doc UI
.get(
  "/docs",
  Scalar({
    theme: "none",
    // url: "/api/openapi.json",
    sources: [
      {
        url: "/api/openapi.json",
        title: "Core Application API",
      },
      {
        url: "/api/betterauth.json",
        title: "Better Auth",
      },
    ],
  }),
)

//Route Fetching BetterAuth endpoints JSON
.get("/betterauth.json", async (c) => {
  const openAPISchema = await auth.api.generateOpenAPISchema();

  return c.json(openAPISchema);
})

.get("/", (c) => {
  return c.json({
    message: "Hello Next.js!",
  });
})

.get("/user", (c) => {
  const session = c.get("session");
  const user = c.get("user");

  if (!user)
    return c.json(
      {
        user: null,
        session: null,
      },
      401,
    );
  return c.json({
    user,
    session,
  });
})

.route("/", app)

const handle =
  (app: { fetch: (req: Request) => Response | Promise<Response> }) =>
  (req: Request) =>
    app.fetch(req);

export const GET = handle(main);
export const POST = handle(main);
export const PUT = handle(main);
export const DELETE = handle(main);
export const PATCH = handle(main);
export const OPTIONS = handle(main);

export type MainAppType = typeof routes;
