# Next.js + Better Auth + Neon PostgreSQL Starter

A full-stack Next.js 16 application combining **Better Auth** (email/password, 6-digit Email OTP, GitHub & Google OAuth, admin RBAC, user impersonation), **Neon PostgreSQL + Drizzle ORM** (custom enums, UUIDv7 keys, GIN & composite indexes, triggers, views, and PL/pgSQL/SQL stored functions), and a **Hono v5** API with **OpenAPI + Scalar** documentation.

---

## Tech Stack

- **Framework:** Next.js `16.5.3` (App Router, Turbopack, React Compiler) & React `19.3.1`
- **Authentication:** Better Auth `1.7.32` + `@better-auth/drizzle-adapter` (`relations-v2`)
- **Database & ORM:** Neon Serverless PostgreSQL (`@neondatabase/serverless`) + Drizzle ORM `1.0.0-rc.6`
- **API & Docs:** Hono `5.0.6` + `hono-openapi` + `@scalar/hono-api-reference`
- **State & Forms:** TanStack React Query `5.108.x`, React Hook Form `7.94.x`, Zod `4.6.x`
- **Email:** Resend + React Email (`@react-email` templates for 6-digit OTP & verification)
- **UI & Styling:** Tailwind CSS v4, `@base-ui/react`, shadcn/ui, `lucide-react`, `next-themes`, `motion`
- **Runtime / Package Manager:** Bun (`bun@1.3.9`)

---

## Key Features

### 1. Authentication & Role-Based Access Control
- **Sign Up / Sign In:** Username + password, Google OAuth, and GitHub OAuth on non-scrolling auth pages (`/sign-in`, `/sign-up`, `/verify-email`).
- **Email Verification via OTP:** 6-digit expiring OTP codes sent with Resend & React Email (`emails/template/otp-email.tsx`).
- **Session & Security:** Cookie-cached sessions, `lastLoginMethod` tracking, `customSession` plugin exposing `isPremiumUser`, `role`, and `banned` status, and strict CORS origin allowlisting via `ALLOWED_ORIGINS`.
- **Admin Control Center (`/admin`):** Protected by middleware (`proxy.ts`) and server-side role checks; supports user management, role updates, banning/unbanning, and user impersonation (`stop-impersonating`).

### 2. Database-First PostgreSQL Architecture (`/postgres` & [`database.md`](./database.md))
Beyond standard CRUD, core workflows and invariants run directly inside Neon PostgreSQL (`database/neon_helpers.sql`):
- **3 Custom Enums:** `user_role`, `todo_priority`, `todo_status`.
- **6 Tables:** Better Auth tables (`users`, `sessions`, `accounts`, `verifications`) with time-ordered `pg_catalog.uuidv7()` primary keys, enhanced `users_todos` (`TEXT[]` tags, `TIMESTAMPTZ` due/completed timestamps), and `todo_activity_logs` (`JSONB` `old_data`/`new_data` snapshots with no FK on `todo_id` so audit history survives deletions).
- **10 Custom Indexes:** Composite B-tree, descending timeline, FK indexes, and a `GIN` index (`idx_users_todos_tags_gin`) on `tags`.
- **10 Triggers (6 Trigger Functions):** Automatic `updated_at` timestamps, lowercase/trimmed email & username normalization, blank-title rejection (`ERRCODE '23514'`), automatic `completed_at` state transitions, archived-todo edit protection (`ERRCODE '22000'`), and full `JSONB` audit logging.
- **8 Views & 13 Stored Functions:** Aggregated user summaries, active session/ban views, overdue math, completion-rate analytics, atomic status toggling, bulk `UUID[]` batch updates, and single-roundtrip `JSONB` dashboard payloads.

> For a complete breakdown of every SQL object, see [`database.md`](./database.md) or visit `/postgres` in the running app.

### 3. Tasks & Workflows App (`/todos`)
- Full-featured Todo board (`components/custom/todos/todo-board.tsx`) backed by `/api/todos/*`.
- Uses PostgreSQL stored functions (`create_todo()`, `toggle_todo_status()`, `search_todos()`, `batch_update_todo_status()`, `archive_completed_todos()`, `get_user_todo_dashboard()`), `todo_summary_view`, and `todo_activity_stream_view`.
- Includes an in-app **Postgres Architecture** modal (`postgres-architecture-modal.tsx`) and activity drawer (`todo-activity-drawer.tsx`).

### 4. Hono API & Interactive Docs (`/api/docs`)
- All custom API routes are mounted via Next.js catch-all route `app/api/[[...route]]/route.ts`:
  - `/api/auth/*` — Better Auth handler
  - `/api/db/*` — User/session Postgres functions & views (`app/api/routes/postgres.route.ts`)
  - `/api/todos/*` — Todo workflow functions, views & CRUD (`app/api/routes/todos.route.ts`)
  - `/api/demo/*` — Demo endpoints (`app/api/routes/demo.route.ts`)
  - `/api/docs` — Scalar UI combining Core Application OpenAPI (`/api/openapi.json`) and Better Auth OpenAPI (`/api/betterauth.json`)

---

## Application Routes

| Route | Access | Description |
| --- | --- | --- |
| `/` | Public | Landing page with feature overview and quick links |
| `/sign-in` | Public | Sign-in form (username/password + GitHub & Google OAuth) |
| `/sign-up` | Public | Sign-up form with debounced username availability check |
| `/verify-email` | Public | 6-digit Email OTP verification page |
| `/todos` | Public (guest fallback) / Authenticated | PostgreSQL-powered Todo board, analytics & activity log |
| `/postgres` | Public | Interactive PostgreSQL architecture explorer & API reference |
| `/dashboard` | Authenticated (`proxy.ts`) | User profile & active session details |
| `/admin` | Admin (`proxy.ts` + role check) | Admin Control Center with TanStack Table user management |
| `/api/docs` | Public | Scalar OpenAPI documentation UI |

---

## Project Structure

```text
my-app/
├── app/
│   ├── (app)/
│   │   ├── admin/page.tsx          # Admin Control Center
│   │   ├── dashboard/page.tsx      # User session & profile dashboard
│   │   ├── postgres/page.tsx       # Interactive PostgreSQL docs page
│   │   └── todos/page.tsx          # Todo board powered by Postgres
│   ├── (auth)/
│   │   ├── sign-in/page.tsx
│   │   ├── sign-up/page.tsx
│   │   └── verify-email/page.tsx
│   ├── api/
│   │   ├── [[...route]]/route.ts   # Hono + Better Auth + Scalar entrypoint
│   │   └── routes/                 # index, demo, postgres (/api/db), todos (/api/todos)
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── custom/                     # Auth forms, navbar, footer, admin table, postgres docs, todos UI
│   └── ui/                         # Base UI / shadcn primitives
├── database/
│   ├── migrations/                 # Drizzle migrations & snapshots
│   ├── schema/                     # auth-schema.ts, app-schema.ts, views-schema.ts, enums.ts
│   ├── apply-sql.ts                # Applies neon_helpers.sql to Neon
│   ├── drizzle.ts                  # Neon Pool + Drizzle instance + extractRows()
│   ├── neon_helpers.sql            # Enums, triggers, views, indexes, stored functions
│   ├── neon-queries.ts             # Wrappers for /api/db
│   ├── todo-queries.ts             # Wrappers for /api/todos
│   └── seed.ts                     # drizzle-seed script
├── emails/                         # React Email templates & Resend actions
├── lib/
│   ├── auth.ts                     # Better Auth server config
│   ├── auth-client.ts              # Better Auth React client
│   ├── env.ts                      # Zod-validated server environment variables
│   ├── hono-client.ts              # Typed Hono RPC client
│   └── utils.ts
├── database.md                     # Detailed PostgreSQL architecture reference
├── drizzle.config.ts
├── next.config.ts
├── package.json
└── proxy.ts                        # Optimistic auth redirect for /dashboard & /admin
```

---

## Environment Variables

Validated at startup by `lib/env.ts` (loaded from `.env.local` in development or `.env.production` in production):

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Secret key for signing sessions/tokens |
| `BETTER_AUTH_URL` | Base URL of the app (e.g. `http://localhost:3000`) |
| `GITHUB_CLIENT_ID` | GitHub OAuth app client ID |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth app client secret |
| `GITHUB_REDIRECT_URI` | GitHub OAuth callback URL |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `GOOGLE_REDIRECT_URI` | Google OAuth callback URL |
| `RESEND_API_KEY` | Resend API key for sending OTP emails |
| `RESEND_EMAIL` | Verified sender email address for Resend |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins for `/api/auth/*` (defaults to `http://localhost:3000`) |

---

## Getting Started

Run all commands inside `my-app/`:

1. **Install dependencies**

   ```bash
   bun install
   ```

2. **Push schema & apply PostgreSQL functions/triggers/views**

   ```bash
   bun run db:push
   bun run db:apply-sql
   ```

3. **(Optional) Seed sample data**

   ```bash
   bun run db:seed
   ```

4. **Start the development server**

   ```bash
   bun dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Script | Description |
| --- | --- |
| `bun dev` | Start Next.js development server |
| `bun run build` | Build production bundle (`next build`) |
| `bun start` | Start production server |
| `bun run lint` | Run ESLint |
| `bun run auth:generate` | Regenerate Better Auth Drizzle schema |
| `bun run db:apply-sql` | Execute `database/neon_helpers.sql` against Neon |
| `bun run db:generate` | Generate Drizzle SQL migrations |
| `bun run db:migrate` | Apply Drizzle migrations |
| `bun run db:push` | Push Drizzle schema directly to Neon |
| `bun run db:studio` | Launch Drizzle Studio |
| `bun run db:seed` | Reset and seed sample users and todos |
