"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Database,
  Zap,
  Eye,
  Terminal,
  Layers,
  Table2,
  Route,
  Copy,
  Check,
  Search,
  AlertTriangle,
  ArrowRight,
  ListTodo,
  FileCode2,
  Shield,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  API_MAPPINGS,
  COMMANDS,
  ENUMS,
  FUNCTIONS,
  IMPLEMENTATION_NOTES,
  INDEXES,
  STATS,
  TABLES,
  TRIGGERS,
  VIEWS,
} from "./postgres-data";

const METHOD_STYLES = {
  GET: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
  POST: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  PATCH: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  DELETE: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
} as const;

function CodeBlock({
  code,
  id,
  copiedKey,
  onCopy,
}: {
  code: string;
  id: string;
  copiedKey: string | null;
  onCopy: (key: string, value: string) => void;
}) {
  const isCopied = copiedKey === id;
  return (
    <div className="relative overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 dark:bg-zinc-900">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onCopy(id, code)}
        className="absolute right-2 top-2 h-7 gap-1 px-2 text-[11px] text-zinc-300 hover:bg-zinc-800 hover:text-white"
      >
        {isCopied ? (
          <Check className="size-3.5 text-emerald-400" />
        ) : (
          <Copy className="size-3.5" />
        )}
        <span>{isCopied ? "Copied" : "Copy"}</span>
      </Button>
      <pre className="overflow-x-auto p-4 pr-20 font-mono text-[11.5px] leading-relaxed text-zinc-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const FLOW_STEPS = [
  {
    icon: ListTodo,
    title: "Next.js UI",
    subtitle: "Todo Board & Admin",
    color: "text-sky-500 bg-sky-500/10",
  },
  {
    icon: Route,
    title: "Hono API",
    subtitle: "/api/db & /api/todos",
    color: "text-violet-500 bg-violet-500/10",
  },
  {
    icon: FileCode2,
    title: "Query Wrappers",
    subtitle: "neon- & todo-queries.ts",
    color: "text-indigo-500 bg-indigo-500/10",
  },
  {
    icon: Terminal,
    title: "13 Functions & 8 Views",
    subtitle: "SQL / PL/pgSQL on Neon",
    color: "text-emerald-500 bg-emerald-500/10",
  },
  {
    icon: Zap,
    title: "10 Triggers & Audit",
    subtitle: "JSONB OLD/NEW snapshots",
    color: "text-amber-500 bg-amber-500/10",
  },
];

export function PostgresDocsView() {
  const [query, setQuery] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("functions");

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const normalized = query.trim().toLowerCase();

  const filteredTables = useMemo(
    () =>
      !normalized
        ? TABLES
        : TABLES.filter(
            (t) =>
              t.name.toLowerCase().includes(normalized) ||
              t.description.toLowerCase().includes(normalized) ||
              t.columns.some(
                (c) =>
                  c.name.toLowerCase().includes(normalized) ||
                  c.purpose.toLowerCase().includes(normalized)
              )
          ),
    [normalized]
  );

  const filteredIndexes = useMemo(
    () =>
      !normalized
        ? INDEXES
        : INDEXES.filter(
            (i) =>
              i.name.toLowerCase().includes(normalized) ||
              i.table.toLowerCase().includes(normalized) ||
              i.type.toLowerCase().includes(normalized) ||
              i.purpose.toLowerCase().includes(normalized)
          ),
    [normalized]
  );

  const filteredTriggers = useMemo(
    () =>
      !normalized
        ? TRIGGERS
        : TRIGGERS.filter(
            (t) =>
              t.name.toLowerCase().includes(normalized) ||
              t.table.toLowerCase().includes(normalized) ||
              t.fnName.toLowerCase().includes(normalized) ||
              t.behavior.toLowerCase().includes(normalized)
          ),
    [normalized]
  );

  const filteredViews = useMemo(
    () =>
      !normalized
        ? VIEWS
        : VIEWS.filter(
            (v) =>
              v.name.toLowerCase().includes(normalized) ||
              v.description.toLowerCase().includes(normalized) ||
              v.sqlFeatures.some((f) => f.toLowerCase().includes(normalized))
          ),
    [normalized]
  );

  const filteredFunctions = useMemo(
    () =>
      !normalized
        ? FUNCTIONS
        : FUNCTIONS.filter(
            (f) =>
              f.name.toLowerCase().includes(normalized) ||
              f.behavior.toLowerCase().includes(normalized) ||
              f.signature.toLowerCase().includes(normalized) ||
              (f.endpoint?.toLowerCase().includes(normalized) ?? false)
          ),
    [normalized]
  );

  const filteredApi = useMemo(
    () =>
      !normalized
        ? API_MAPPINGS
        : API_MAPPINGS.filter(
            (a) =>
              a.path.toLowerCase().includes(normalized) ||
              a.wrapper.toLowerCase().includes(normalized) ||
              a.dbObjects.toLowerCase().includes(normalized) ||
              a.method.toLowerCase().includes(normalized)
          ),
    [normalized]
  );

  return (
    <div className="relative isolate overflow-hidden pb-20">
      {/* Subtle Gradient Glow matching homepage */}
      <div className="pointer-events-none absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-72">
        <div
          style={{
            clipPath:
              "polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)",
          }}
          className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[25deg] bg-linear-to-tr from-sky-500/25 via-primary/20 to-emerald-500/20 opacity-40 sm:left-[calc(50%-28rem)] sm:w-[70rem]"
        />
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        {/* Hero */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur-sm">
              <Database className="size-3.5 text-sky-500" />
              <span>Neon PostgreSQL • Drizzle ORM 1.0 RC • Hono v5</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              PostgreSQL{" "}
              <span className="bg-linear-to-r from-sky-500 via-primary to-emerald-500 bg-clip-text text-transparent">
                Database Architecture
              </span>
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              This project pushes core logic straight into PostgreSQL — native enums,
              time-ordered UUIDv7 keys, enhanced array &amp; JSONB columns, GIN/composite
              indexes, automated audit &amp; state-machine triggers, analytical views, and
              13 PL/pgSQL &amp; SQL stored functions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/todos"
              className={cn(buttonVariants({ variant: "default" }), "gap-2 rounded-xl")}
            >
              <ListTodo className="size-4" />
              <span>Try Live Todos</span>
            </Link>
            <Link
              href="/api/docs"
              className={cn(buttonVariants({ variant: "outline" }), "gap-2 rounded-xl")}
            >
              <Terminal className="size-4" />
              <span>Open API Docs</span>
            </Link>
          </div>
        </div>

        {/* Stat Strip */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {STATS.map((stat) => (
            <Card
              key={stat.label}
              className="gap-1 border-border/60 bg-card/70 py-4 backdrop-blur-sm"
            >
              <CardContent className="px-4">
                <p className="text-2xl font-extrabold tracking-tight text-foreground">
                  {stat.value}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-foreground/90">
                  {stat.label}
                </p>
                <p className="text-[11px] text-muted-foreground">{stat.detail}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Architecture Flow */}
        <Card className="mt-6 gap-4 border-border/60 bg-card/70 py-5 backdrop-blur-sm">
          <CardHeader className="pb-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <Shield className="size-4 text-primary" />
              <span>End-to-End Request &amp; Database Flow</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Writes flow through Hono routes and Drizzle into PostgreSQL functions where
              triggers enforce validation, state transitions, and JSONB auditing automatically.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-5 sm:gap-3">
              {FLOW_STEPS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="relative flex items-center gap-2">
                    <div className="flex w-full items-center gap-3 rounded-xl border border-border/60 bg-background/70 p-3">
                      <div
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-lg",
                          step.color
                        )}
                      >
                        <Icon className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {step.title}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {step.subtitle}
                        </p>
                      </div>
                    </div>
                    {i < FLOW_STEPS.length - 1 && (
                      <ArrowRight className="hidden size-4 shrink-0 text-muted-foreground/60 sm:block" />
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Search Filter */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter functions, views, triggers, tables, indexes, routes..."
              className="pl-9 rounded-xl"
            />
          </div>
          {query && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setQuery("")}
              className="w-fit text-xs"
            >
              Clear filter
            </Button>
          )}
        </div>

        {/* Main Tabbed Explorer */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4 w-full">
          <TabsList className="grid h-auto w-full grid-cols-2 gap-1 p-1 sm:grid-cols-3 lg:grid-cols-6">
            <TabsTrigger value="functions" className="gap-1.5 text-xs">
              <Terminal className="size-3.5" />
              <span>Functions ({filteredFunctions.length})</span>
            </TabsTrigger>
            <TabsTrigger value="triggers" className="gap-1.5 text-xs">
              <Zap className="size-3.5" />
              <span>Triggers ({filteredTriggers.length})</span>
            </TabsTrigger>
            <TabsTrigger value="views" className="gap-1.5 text-xs">
              <Eye className="size-3.5" />
              <span>Views ({filteredViews.length})</span>
            </TabsTrigger>
            <TabsTrigger value="tables" className="gap-1.5 text-xs">
              <Table2 className="size-3.5" />
              <span>Tables ({filteredTables.length})</span>
            </TabsTrigger>
            <TabsTrigger value="indexes" className="gap-1.5 text-xs">
              <Layers className="size-3.5" />
              <span>Indexes &amp; Enums</span>
            </TabsTrigger>
            <TabsTrigger value="api" className="gap-1.5 text-xs">
              <Route className="size-3.5" />
              <span>API Map ({filteredApi.length})</span>
            </TabsTrigger>
          </TabsList>

          {/* FUNCTIONS TAB */}
          <TabsContent value="functions" className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                All 13 routines are PostgreSQL <code className="font-mono text-foreground">FUNCTION</code>s
                (SQL / PL/pgSQL), not <code className="font-mono text-foreground">CREATE PROCEDURE</code>.
              </span>
              <Badge variant="outline" className="font-mono text-[10px]">
                database/neon_helpers.sql
              </Badge>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {filteredFunctions.map((fn) => (
                <Card key={fn.name} className="gap-3 border-border/60 bg-card/70 py-4">
                  <CardHeader className="gap-1.5 pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="font-mono text-sm font-bold text-foreground">
                        {fn.name}()
                      </CardTitle>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="secondary" className="text-[10px]">
                          {fn.group}
                        </Badge>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {fn.language}
                          {fn.volatility ? ` • ${fn.volatility}` : ""}
                        </Badge>
                      </div>
                    </div>
                    <CardDescription className="text-xs leading-relaxed">
                      {fn.behavior}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                      <span>
                        Returns:{" "}
                        <code className="font-mono text-foreground">{fn.returns}</code>
                      </span>
                      {fn.wrapper && (
                        <span>
                          Wrapper:{" "}
                          <code className="font-mono text-foreground">{fn.wrapper}</code>
                        </span>
                      )}
                      {fn.endpoint && (
                        <span>
                          Route:{" "}
                          <code className="font-mono text-sky-600 dark:text-sky-400">
                            {fn.endpoint}
                          </code>
                        </span>
                      )}
                    </div>
                    <CodeBlock
                      id={`fn-${fn.name}`}
                      code={fn.sql}
                      copiedKey={copiedKey}
                      onCopy={copyText}
                    />
                  </CardContent>
                </Card>
              ))}
            </div>
            {filteredFunctions.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No functions match &ldquo;{query}&rdquo;.
              </p>
            )}
          </TabsContent>

          {/* TRIGGERS TAB */}
          <TabsContent value="triggers" className="mt-5 space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {filteredTriggers.map((trg) => (
                <Card key={trg.name} className="gap-3 border-border/60 bg-card/70 py-4">
                  <CardHeader className="gap-1.5 pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="font-mono text-sm font-bold text-foreground">
                        {trg.name}
                      </CardTitle>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {trg.timing} {trg.event}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <span>
                        Table: <code className="font-mono text-foreground">{trg.table}</code>
                      </span>
                      <span>•</span>
                      <span>
                        Fn: <code className="font-mono text-foreground">{trg.fnName}</code>
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {trg.behavior}
                    </p>
                    {trg.sql && (
                      <CodeBlock
                        id={`trg-${trg.name}`}
                        code={trg.sql}
                        copiedKey={copiedKey}
                        onCopy={copyText}
                      />
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
            {filteredTriggers.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No triggers match &ldquo;{query}&rdquo;.
              </p>
            )}
          </TabsContent>

          {/* VIEWS TAB */}
          <TabsContent value="views" className="mt-5 space-y-4">
            <div className="grid gap-4">
              {filteredViews.map((view) => (
                <Card key={view.name} className="gap-3 border-border/60 bg-card/70 py-4">
                  <CardHeader className="gap-1.5 pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="font-mono text-sm font-bold text-foreground">
                        {view.name}
                      </CardTitle>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="secondary" className="text-[10px]">
                          {view.group}
                        </Badge>
                        {view.endpoint && (
                          <Badge
                            variant="outline"
                            className="font-mono text-[10px] text-sky-600 dark:text-sky-400"
                          >
                            {view.endpoint}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <CardDescription className="text-xs">{view.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {view.sqlFeatures.map((feat) => (
                        <Badge key={feat} variant="outline" className="text-[10px]">
                          {feat}
                        </Badge>
                      ))}
                      <span className="ml-auto text-[11px] font-mono text-muted-foreground">
                        {view.source}
                      </span>
                    </div>
                    <CodeBlock
                      id={`view-${view.name}`}
                      code={view.sql}
                      copiedKey={copiedKey}
                      onCopy={copyText}
                    />
                  </CardContent>
                </Card>
              ))}
            </div>
            {filteredViews.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No views match &ldquo;{query}&rdquo;.
              </p>
            )}
          </TabsContent>

          {/* TABLES TAB */}
          <TabsContent value="tables" className="mt-5 space-y-4">
            {filteredTables.map((table) => (
              <Card key={table.name} className="gap-3 border-border/60 bg-card/70 py-4">
                <CardHeader className="gap-1 pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="font-mono text-base font-bold text-foreground">
                      {table.name}
                    </CardTitle>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="secondary" className="text-[10px]">
                        {table.group}
                      </Badge>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        PK: {table.pkStrategy}
                      </Badge>
                    </div>
                  </div>
                  <CardDescription className="text-xs">{table.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto rounded-xl border border-border/60">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Column</th>
                          <th className="px-3 py-2 font-semibold">Type</th>
                          <th className="px-3 py-2 font-semibold">Constraints</th>
                          <th className="px-3 py-2 font-semibold">Purpose</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50">
                        {table.columns.map((col) => (
                          <tr key={col.name} className="hover:bg-muted/20">
                            <td className="px-3 py-2 font-mono font-medium text-foreground whitespace-nowrap">
                              {col.name}
                              {col.enhanced && (
                                <Badge className="ml-2 px-1.5 py-0 text-[9px]">
                                  Enhanced
                                </Badge>
                              )}
                            </td>
                            <td className="px-3 py-2 font-mono text-sky-600 dark:text-sky-400 whitespace-nowrap">
                              {col.type}
                            </td>
                            <td className="px-3 py-2 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                              {col.constraint}
                            </td>
                            <td className="px-3 py-2 text-muted-foreground">
                              {col.purpose}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            ))}
            {filteredTables.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No tables match &ldquo;{query}&rdquo;.
              </p>
            )}
          </TabsContent>

          {/* INDEXES & ENUMS TAB */}
          <TabsContent value="indexes" className="mt-5 space-y-5">
            <div className="grid gap-4 md:grid-cols-3">
              {ENUMS.map((en) => (
                <Card key={en.name} className="gap-2.5 border-border/60 bg-card/70 py-4">
                  <CardHeader className="gap-1 pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="font-mono text-sm font-bold text-foreground">
                        {en.name}
                      </CardTitle>
                      <Badge variant="outline" className="text-[10px]">
                        ENUM
                      </Badge>
                    </div>
                    <CardDescription className="text-[11px]">
                      Used by: {en.usedBy}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {en.values.map((v) => (
                        <Badge key={v} variant="secondary" className="font-mono text-[10px]">
                          &apos;{v}&apos;
                        </Badge>
                      ))}
                    </div>
                    {en.note && (
                      <p className="text-[11px] text-muted-foreground">{en.note}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="gap-3 border-border/60 bg-card/70 py-4">
              <CardHeader className="gap-1 pb-0">
                <CardTitle className="text-base">
                  Custom Indexes ({filteredIndexes.length})
                </CardTitle>
                <CardDescription className="text-xs">
                  Composite B-tree, descending timeline, single-column FK, and GIN array indexes.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto rounded-xl border border-border/60">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Index Name</th>
                        <th className="px-3 py-2 font-semibold">Table</th>
                        <th className="px-3 py-2 font-semibold">Type</th>
                        <th className="px-3 py-2 font-semibold">Definition</th>
                        <th className="px-3 py-2 font-semibold">Purpose</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {filteredIndexes.map((idx) => (
                        <tr key={idx.name} className="hover:bg-muted/20">
                          <td className="px-3 py-2 font-mono font-medium text-foreground whitespace-nowrap">
                            {idx.name}
                          </td>
                          <td className="px-3 py-2 font-mono text-muted-foreground whitespace-nowrap">
                            {idx.table}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <Badge
                              variant={idx.type === "GIN" ? "default" : "secondary"}
                              className="text-[10px]"
                            >
                              {idx.type}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] text-sky-600 dark:text-sky-400 whitespace-nowrap">
                            {idx.columns}
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">
                            {idx.purpose}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* API MAP TAB */}
          <TabsContent value="api" className="mt-5">
            <Card className="gap-3 border-border/60 bg-card/70 py-4">
              <CardHeader className="gap-1 pb-0">
                <CardTitle className="text-base">
                  Hono API → Wrapper → PostgreSQL Mapping
                </CardTitle>
                <CardDescription className="text-xs">
                  Mounted in <code className="font-mono">app/api/routes/index.route.ts</code>{" "}
                  at <code className="font-mono">/api/db</code> and{" "}
                  <code className="font-mono">/api/todos</code>.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto rounded-xl border border-border/60">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Method</th>
                        <th className="px-3 py-2 font-semibold">Endpoint</th>
                        <th className="px-3 py-2 font-semibold">TS Wrapper</th>
                        <th className="px-3 py-2 font-semibold">PostgreSQL Object(s)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {filteredApi.map((row) => (
                        <tr
                          key={`${row.method}-${row.path}`}
                          className="hover:bg-muted/20"
                        >
                          <td className="px-3 py-2 whitespace-nowrap">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold",
                                METHOD_STYLES[row.method]
                              )}
                            >
                              {row.method}
                            </span>
                          </td>
                          <td className="px-3 py-2 font-mono font-medium text-foreground whitespace-nowrap">
                            {row.path}
                          </td>
                          <td className="px-3 py-2 font-mono text-muted-foreground whitespace-nowrap">
                            {row.wrapper}
                          </td>
                          <td className="px-3 py-2 font-mono text-emerald-600 dark:text-emerald-400">
                            {row.dbObjects}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Bottom Row: Commands + Caveats */}
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <Card className="gap-3 border-border/60 bg-card/70 py-5">
            <CardHeader className="gap-1 pb-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Terminal className="size-4 text-emerald-500" />
                <span>Database Commands</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Run inside <code className="font-mono">my-app/</code>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {COMMANDS.map((item) => (
                <div
                  key={item.cmd}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/50 bg-muted/30 px-3 py-2"
                >
                  <div className="min-w-0">
                    <code className="font-mono text-xs font-semibold text-foreground">
                      {item.cmd}
                    </code>
                    <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 shrink-0"
                    onClick={() => copyText(`cmd-${item.cmd}`, item.cmd)}
                    aria-label={`Copy ${item.cmd}`}
                  >
                    {copiedKey === `cmd-${item.cmd}` ? (
                      <Check className="size-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="gap-3 border-amber-500/30 bg-amber-500/5 py-5">
            <CardHeader className="gap-1 pb-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="size-4 text-amber-500" />
                <span>Implementation Notes &amp; Caveats</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Subtle details worth keeping in mind when evolving the schema.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {IMPLEMENTATION_NOTES.map((note) => (
                <div
                  key={note.title}
                  className="rounded-lg border border-border/50 bg-background/70 p-3"
                >
                  <p className="text-xs font-semibold text-foreground">{note.title}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                    {note.body}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
