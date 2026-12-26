"use client";

import { CheckCircle2, Clock, AlertTriangle, ListTodo, TrendingUp, Sparkles } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { TodoDashboardMetrics } from "./todo-types";

export function TodoStatsBar({
  metrics,
  isLoading,
}: {
  metrics?: TodoDashboardMetrics | null;
  isLoading?: boolean;
}) {
  const total = metrics?.total_todos ?? 0;
  const completed = metrics?.completed_count ?? 0;
  const pending = metrics?.pending_count ?? 0;
  const inProgress = metrics?.in_progress_count ?? 0;
  const overdue = metrics?.overdue_count ?? 0;
  const rate = metrics?.completion_rate ?? 0;

  return (
    <div className="space-y-3">
      {/* 4 Cards Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {/* Total Tasks */}
        <div className="relative overflow-hidden rounded-xl border border-border/60 bg-card p-4 shadow-xs transition-all hover:border-primary/40 hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Tasks</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ListTodo className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-foreground">
              {isLoading ? "..." : total}
            </span>
            <span className="text-[11px] text-muted-foreground">in database</span>
          </div>
        </div>

        {/* In Progress / Active */}
        <div className="relative overflow-hidden rounded-xl border border-border/60 bg-card p-4 shadow-xs transition-all hover:border-sky-500/40 hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Active Tasks</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-500">
              <Clock className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-foreground">
              {isLoading ? "..." : pending + inProgress}
            </span>
            <span className="text-[11px] text-muted-foreground">
              ({inProgress} in progress)
            </span>
          </div>
        </div>

        {/* Completed */}
        <div className="relative overflow-hidden rounded-xl border border-border/60 bg-card p-4 shadow-xs transition-all hover:border-emerald-500/40 hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Completed</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-foreground">
              {isLoading ? "..." : completed}
            </span>
            <Badge
              variant="secondary"
              className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] font-semibold"
            >
              {rate}%
            </Badge>
          </div>
        </div>

        {/* Overdue */}
        <div
          className={`relative overflow-hidden rounded-xl border p-4 shadow-xs transition-all ${
            overdue > 0
              ? "border-red-500/40 bg-red-500/5 hover:border-red-500/60"
              : "border-border/60 bg-card hover:border-muted-foreground/30"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Overdue</span>
            <div
              className={`flex size-7 items-center justify-center rounded-lg ${
                overdue > 0
                  ? "bg-red-500/20 text-red-500"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <AlertTriangle className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-extrabold tracking-tight ${
                overdue > 0 ? "text-red-500 font-black" : "text-foreground"
              }`}
            >
              {isLoading ? "..." : overdue}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {overdue > 0 ? "needs attention" : "all on track"}
            </span>
          </div>
        </div>
      </div>

      {/* Completion Rate & Priority Pill Bar */}
      <div className="rounded-xl border border-border/60 bg-muted/20 p-3 sm:flex sm:items-center sm:justify-between sm:gap-4">
        <div className="flex items-center gap-2.5 sm:max-w-md w-full">
          <div className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <TrendingUp className="size-3.5" />
          </div>
          <div className="w-full space-y-1">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-muted-foreground">Postgres Calculated Completion Rate</span>
              <span className="font-semibold text-foreground">{rate}%</span>
            </div>
            <Progress value={rate} className="h-1.5 w-full bg-muted" />
          </div>
        </div>

        {/* Priority Counts */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 sm:mt-0">
          <span className="text-[11px] text-muted-foreground mr-1">Priorities:</span>
          {(metrics?.urgent_count ?? 0) > 0 && (
            <Badge variant="outline" className="border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 text-[10px]">
              Urgent: {metrics?.urgent_count}
            </Badge>
          )}
          {(metrics?.high_count ?? 0) > 0 && (
            <Badge variant="outline" className="border-orange-500/30 bg-orange-500/10 text-orange-600 dark:text-orange-400 text-[10px]">
              High: {metrics?.high_count}
            </Badge>
          )}
          {(metrics?.medium_count ?? 0) > 0 && (
            <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px]">
              Medium: {metrics?.medium_count}
            </Badge>
          )}
          {(metrics?.low_count ?? 0) > 0 && (
            <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px]">
              Low: {metrics?.low_count}
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
}
