"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Database,
  Zap,
  Eye,
  Terminal,
  Layers,
  Copy,
  Check,
  Code2,
} from "lucide-react";

export function PostgresArchitectureModal({
  trigger,
}: {
  trigger?: React.ReactNode;
}) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyCode = (key: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const triggersCode = `-- 1. State Machine & Completed_At Trigger
CREATE OR REPLACE FUNCTION handle_todo_status_transitions()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.status = 'completed' AND (TG_OP = 'INSERT' OR OLD.status != 'completed') THEN
        IF NEW.completed_at IS NULL THEN NEW.completed_at = NOW(); END IF;
    ELSIF NEW.status != 'completed' AND (TG_OP = 'UPDATE' AND OLD.status = 'completed') THEN
        NEW.completed_at = NULL;
    END IF;
    RETURN NEW;
END;
$$;

-- 2. Audit Trail Trigger (Captures JSON diffs on INSERT/UPDATE/DELETE)
CREATE OR REPLACE FUNCTION audit_todo_activity()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_user_id UUID; v_todo_id UUID; v_action TEXT;
    v_old JSONB := NULL; v_new JSONB := NULL;
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_user_id := NEW.user_id; v_todo_id := NEW.id; v_action := 'created';
        v_new := to_jsonb(NEW);
    ELSIF TG_OP = 'UPDATE' THEN
        v_user_id := NEW.user_id; v_todo_id := NEW.id;
        v_old := to_jsonb(OLD); v_new := to_jsonb(NEW);
        IF OLD.status != NEW.status THEN v_action := 'status_changed';
        ELSIF OLD.priority != NEW.priority THEN v_action := 'priority_changed';
        ELSE v_action := 'updated'; END IF;
    ELSIF TG_OP = 'DELETE' THEN
        v_user_id := OLD.user_id; v_todo_id := OLD.id; v_action := 'deleted';
        v_old := to_jsonb(OLD);
    END IF;
    INSERT INTO todo_activity_logs (todo_id, user_id, action, details, old_data, new_data)
    VALUES (v_todo_id, v_user_id, v_action, 'Auto-logged by PostgreSQL', v_old, v_new);
    RETURN COALESCE(NEW, OLD);
END;
$$;`;

  const viewsCode = `-- 1. Todo Summary View with calculated logic in PostgreSQL
CREATE OR REPLACE VIEW todo_summary_view AS
SELECT
    t.id, t.user_id, t.todos_title AS title, t.todos_desc AS description,
    t.status, t.priority, t.due_date, t.completed_at, t.tags,
    u.name AS user_name, u.email AS user_email,
    -- Computed business logic
    CASE
        WHEN t.due_date IS NOT NULL AND t.due_date < NOW() AND t.status NOT IN ('completed', 'archived') THEN true
        ELSE false
    END AS is_overdue,
    CASE
        WHEN t.due_date IS NOT NULL THEN ROUND(EXTRACT(EPOCH FROM (t.due_date - NOW())) / 86400, 1)
        ELSE NULL
    END AS days_until_due,
    (SELECT COUNT(*) FROM todo_activity_logs l WHERE l.todo_id = t.id) AS activity_count
FROM users_todos t JOIN users u ON t.user_id = u.id;

-- 2. Todo Analytics View (Aggregated per User)
CREATE OR REPLACE VIEW todo_analytics_view AS
SELECT
    u.id AS user_id,
    COUNT(t.id) AS total_todos,
    COUNT(t.id) FILTER (WHERE t.status = 'completed') AS completed_count,
    COUNT(t.id) FILTER (WHERE t.due_date < NOW() AND t.status NOT IN ('completed', 'archived')) AS overdue_count,
    ROUND((COUNT(t.id) FILTER (WHERE t.status = 'completed')::numeric / NULLIF(COUNT(t.id), 0)::numeric) * 100, 1) AS completion_rate
FROM users u LEFT JOIN users_todos t ON u.id = t.user_id GROUP BY u.id;`;

  const functionsCode = `-- 1. Search Function with GIN Array index & ILIKE
CREATE OR REPLACE FUNCTION search_todos(
    p_user_id UUID, p_query TEXT DEFAULT '', p_status TEXT DEFAULT NULL,
    p_priority TEXT DEFAULT NULL, p_tag TEXT DEFAULT NULL,
    p_limit INT DEFAULT 50, p_offset INT DEFAULT 0
) RETURNS TABLE (...) LANGUAGE sql STABLE AS $$
    SELECT t.id, t.user_id, t.todos_title, t.status, t.priority, t.due_date, t.tags
    FROM users_todos t
    WHERE t.user_id = p_user_id
      AND (p_query = '' OR t.todos_title ILIKE '%' || p_query || '%')
      AND (p_status IS NULL OR t.status::TEXT = p_status)
      AND (p_tag IS NULL OR p_tag = ANY(t.tags))
    ORDER BY t.created_at DESC LIMIT p_limit OFFSET p_offset;
$$;

-- 2. Aggregated JSONB Dashboard Function
CREATE OR REPLACE FUNCTION get_user_todo_dashboard(p_user_id UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE AS $$
DECLARE v_stats RECORD; v_recent_activity JSONB;
BEGIN
    SELECT * INTO v_stats FROM todo_analytics_view WHERE user_id = p_user_id;
    SELECT COALESCE(jsonb_agg(act), '[]'::JSONB) INTO v_recent_activity
    FROM (SELECT log_id, action, details, created_at, todo_title FROM todo_activity_stream_view WHERE user_id = p_user_id LIMIT 10) act;
    RETURN jsonb_build_object('metrics', to_jsonb(v_stats), 'recent_activities', v_recent_activity);
END;
$$;`;

  const indexCode = `-- Advanced Indexing
-- 1. GIN (Generalized Inverted Index) for array containment queries (tags @> ARRAY['sql'])
CREATE INDEX idx_users_todos_tags_gin ON users_todos USING GIN (tags);

-- 2. Composite B-tree index for user + status filtering
CREATE INDEX idx_users_todos_user_status ON users_todos(user_id, status);

-- 3. Due Date index for overdue alerts
CREATE INDEX idx_users_todos_due_date ON users_todos(due_date);

-- 4. Audit Log timeline index
CREATE INDEX idx_todo_activity_logs_user_id ON todo_activity_logs(user_id, created_at DESC);`;

  return (
    <Dialog>
      {trigger ? (
        <DialogTrigger>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger className="inline-flex items-center gap-2 rounded-md border border-primary/30 bg-primary/5 hover:bg-primary/10 text-primary px-3 py-1.5 text-xs font-medium cursor-pointer shadow-xs transition-colors">
          <Database className="size-3.5 text-primary" />
          <span>Postgres Architecture</span>
          <Badge variant="secondary" className="px-1.5 py-0 text-[10px] font-semibold">
            Live SQL
          </Badge>
        </DialogTrigger>
      )}
      <DialogContent className="max-w-4xl max-h-[88vh] overflow-y-auto p-6">
        <DialogHeader className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
              <Database className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold tracking-tight">
                Advanced PostgreSQL Architecture
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                How this Todo application leverages PostgreSQL views, triggers, stored functions, and GIN indexes on Neon.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Feature Badges Overview */}
        <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
          <div className="rounded-lg border border-border/60 bg-muted/30 p-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Zap className="size-3.5 text-amber-500" />
              <span>5 Triggers</span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Auto updated_at, status transitions, JSON audit logs & sanitization
            </p>
          </div>
          <div className="rounded-lg border border-border/60 bg-muted/30 p-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Eye className="size-3.5 text-sky-500" />
              <span>3 Views</span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Summary view, analytics rate view, and live audit stream view
            </p>
          </div>
          <div className="rounded-lg border border-border/60 bg-muted/30 p-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Terminal className="size-3.5 text-emerald-500" />
              <span>6 Functions</span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Atomic status toggle, array search, batch operations, JSONB analytics
            </p>
          </div>
          <div className="rounded-lg border border-border/60 bg-muted/30 p-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Layers className="size-3.5 text-purple-500" />
              <span>GIN & Enums</span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Native enums, GIN index for text[] tags & composite indexes
            </p>
          </div>
        </div>

        {/* Code Tabs */}
        <Tabs defaultValue="triggers" className="w-full pt-2">
          <TabsList className="grid grid-cols-4 w-full h-9">
            <TabsTrigger value="triggers" className="text-xs">
              Triggers
            </TabsTrigger>
            <TabsTrigger value="views" className="text-xs">
              Views
            </TabsTrigger>
            <TabsTrigger value="functions" className="text-xs">
              Functions
            </TabsTrigger>
            <TabsTrigger value="indexes" className="text-xs">
              Indexes & Enums
            </TabsTrigger>
          </TabsList>

          <TabsContent value="triggers" className="mt-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Triggers active on table <code className="font-mono text-primary">users_todos</code></span>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-xs"
                onClick={() => copyCode("triggers", triggersCode)}
              >
                {copiedKey === "triggers" ? (
                  <Check className="size-3.5 text-emerald-500" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                <span>{copiedKey === "triggers" ? "Copied" : "Copy SQL"}</span>
              </Button>
            </div>
            <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3.5 font-mono text-[11px] leading-relaxed text-zinc-100 dark:bg-zinc-900 border border-zinc-800">
              <code>{triggersCode}</code>
            </pre>
          </TabsContent>

          <TabsContent value="views" className="mt-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Dynamic Views querying relations with zero application overhead</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-xs"
                onClick={() => copyCode("views", viewsCode)}
              >
                {copiedKey === "views" ? (
                  <Check className="size-3.5 text-emerald-500" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                <span>{copiedKey === "views" ? "Copied" : "Copy SQL"}</span>
              </Button>
            </div>
            <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3.5 font-mono text-[11px] leading-relaxed text-zinc-100 dark:bg-zinc-900 border border-zinc-800">
              <code>{viewsCode}</code>
            </pre>
          </TabsContent>

          <TabsContent value="functions" className="mt-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>PL/pgSQL and SQL functions running directly in PostgreSQL</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-xs"
                onClick={() => copyCode("functions", functionsCode)}
              >
                {copiedKey === "functions" ? (
                  <Check className="size-3.5 text-emerald-500" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                <span>{copiedKey === "functions" ? "Copied" : "Copy SQL"}</span>
              </Button>
            </div>
            <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3.5 font-mono text-[11px] leading-relaxed text-zinc-100 dark:bg-zinc-900 border border-zinc-800">
              <code>{functionsCode}</code>
            </pre>
          </TabsContent>

          <TabsContent value="indexes" className="mt-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>GIN array indexes and high-performance composite B-tree indices</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-xs"
                onClick={() => copyCode("indexes", indexCode)}
              >
                {copiedKey === "indexes" ? (
                  <Check className="size-3.5 text-emerald-500" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                <span>{copiedKey === "indexes" ? "Copied" : "Copy SQL"}</span>
              </Button>
            </div>
            <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3.5 font-mono text-[11px] leading-relaxed text-zinc-100 dark:bg-zinc-900 border border-zinc-800">
              <code>{indexCode}</code>
            </pre>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
