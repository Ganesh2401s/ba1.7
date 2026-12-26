"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Activity,
  Zap,
  CheckCircle2,
  Trash2,
  Edit,
  PlusCircle,
  Clock,
  ChevronDown,
  ChevronRight,
  Database,
} from "lucide-react";
import { TodoActivityLog } from "./todo-types";

export function TodoActivityDrawer({
  activities,
  isLoading,
  trigger,
}: {
  activities?: TodoActivityLog[];
  isLoading?: boolean;
  trigger?: React.ReactNode;
}) {
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const getActionBadge = (action: string) => {
    switch (action) {
      case "created":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1 text-[10px]">
            <PlusCircle className="size-3" />
            Created
          </Badge>
        );
      case "status_changed":
        return (
          <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30 gap-1 text-[10px]">
            <CheckCircle2 className="size-3" />
            Status Changed
          </Badge>
        );
      case "priority_changed":
        return (
          <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 gap-1 text-[10px]">
            <Zap className="size-3" />
            Priority Changed
          </Badge>
        );
      case "updated":
        return (
          <Badge className="bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30 gap-1 text-[10px]">
            <Edit className="size-3" />
            Updated
          </Badge>
        );
      case "deleted":
        return (
          <Badge className="bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30 gap-1 text-[10px]">
            <Trash2 className="size-3" />
            Deleted
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-[10px]">
            {action}
          </Badge>
        );
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) + " · " + d.toLocaleDateString();
    } catch {
      return dateStr;
    }
  };

  return (
    <Sheet>
      {trigger ? (
        <SheetTrigger>{trigger}</SheetTrigger>
      ) : (
        <SheetTrigger className="inline-flex items-center gap-2 rounded-md border border-border/60 hover:bg-muted px-3 py-1.5 text-xs font-medium cursor-pointer shadow-xs transition-colors">
          <Activity className="size-3.5 text-amber-500" />
          <span>Audit Trail</span>
          <Badge variant="secondary" className="px-1.5 py-0 text-[10px] font-semibold">
            Trigger Log
          </Badge>
        </SheetTrigger>
      )}
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-6">
        <SheetHeader className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500">
              <Zap className="size-4" />
            </div>
            <div>
              <SheetTitle className="text-lg font-bold">
                Postgres Trigger Audit Trail
              </SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground">
                Automatic audit records captured by <code className="font-mono text-primary text-[11px]">trg_users_todos_audit</code>
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Info Banner */}
        <div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-muted-foreground flex items-start gap-2">
          <Database className="size-4 text-amber-500 shrink-0 mt-0.5" />
          <span>
            Every insert, status change, priority update, and deletion is recorded automatically by a PostgreSQL trigger without any manual ORM logging code.
          </span>
        </div>

        {/* Timeline list */}
        <div className="mt-5 space-y-3">
          {isLoading ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              Loading Postgres audit logs...
            </div>
          ) : !activities || activities.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No audit logs recorded yet. Create or toggle a todo to see the trigger in action!
            </div>
          ) : (
            activities.map((log) => {
              const isExpanded = expandedLogId === log.log_id;
              const hasDiff = log.old_data || log.new_data;

              return (
                <div
                  key={log.log_id}
                  className="rounded-lg border border-border/60 bg-card p-3 shadow-2xs transition-all hover:border-border"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {getActionBadge(log.action)}
                        <span className="font-medium text-xs text-foreground truncate max-w-[180px]">
                          {log.todo_title || "Untitled Task"}
                        </span>
                      </div>
                      {log.details && (
                        <p className="text-[11px] text-muted-foreground">
                          {log.details}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {formatDate(log.created_at)}
                    </span>
                  </div>

                  {/* Collapsible JSON diff */}
                  {hasDiff && (
                    <div className="mt-2.5 pt-2 border-t border-border/40">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedLogId(isExpanded ? null : log.log_id)
                        }
                        className="flex items-center gap-1 text-[10px] font-medium text-primary hover:underline"
                      >
                        {isExpanded ? (
                          <ChevronDown className="size-3" />
                        ) : (
                          <ChevronRight className="size-3" />
                        )}
                        <span>{isExpanded ? "Hide JSONB Diff" : "View Postgres JSONB Snapshot"}</span>
                      </button>

                      {isExpanded && (
                        <div className="mt-2 space-y-2 text-[10px]">
                          {log.old_data && (
                            <div>
                              <span className="font-semibold text-red-500">
                                OLD STATE:
                              </span>
                              <pre className="mt-1 overflow-x-auto rounded bg-zinc-950 p-2 font-mono text-[10px] text-zinc-200">
                                {JSON.stringify(log.old_data, null, 2)}
                              </pre>
                            </div>
                          )}
                          {log.new_data && (
                            <div>
                              <span className="font-semibold text-emerald-500">
                                NEW STATE:
                              </span>
                              <pre className="mt-1 overflow-x-auto rounded bg-zinc-950 p-2 font-mono text-[10px] text-zinc-200">
                                {JSON.stringify(log.new_data, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
