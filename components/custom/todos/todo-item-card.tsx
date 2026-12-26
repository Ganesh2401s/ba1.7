"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MoreVertical,
  Calendar,
  AlertTriangle,
  Zap,
  Tag,
  Trash2,
  Edit,
  Clock,
  Archive,
  CheckCircle2,
} from "lucide-react";
import { TodoItem, TodoPriority, TodoStatus } from "./todo-types";

export function TodoItemCard({
  todo,
  isSelected,
  onSelectToggle,
  onStatusToggle,
  onEdit,
  onDelete,
  onViewActivity,
}: {
  todo: TodoItem;
  isSelected?: boolean;
  onSelectToggle?: () => void;
  onStatusToggle: (todoId: string) => Promise<void>;
  onEdit: (todo: TodoItem) => void;
  onDelete: (todoId: string) => Promise<void>;
  onViewActivity?: () => void;
}) {
  const [isToggling, setIsToggling] = useState(false);

  const isCompleted = todo.status === "completed";
  const isArchived = todo.status === "archived";

  const handleToggle = async () => {
    try {
      setIsToggling(true);
      await onStatusToggle(todo.id);
    } finally {
      setIsToggling(false);
    }
  };

  const getPriorityBadge = (priority: TodoPriority) => {
    switch (priority) {
      case "urgent":
        return (
          <Badge className="bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30 text-[10px] font-bold tracking-wide uppercase px-2 py-0 animate-pulse">
            Urgent
          </Badge>
        );
      case "high":
        return (
          <Badge className="bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30 text-[10px] font-semibold px-2 py-0">
            High
          </Badge>
        );
      case "medium":
        return (
          <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] font-medium px-2 py-0">
            Medium
          </Badge>
        );
      case "low":
        return (
          <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30 text-[10px] font-medium px-2 py-0">
            Low
          </Badge>
        );
    }
  };

  const formatDueDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div
      className={`group relative flex flex-col justify-between rounded-xl border p-4 transition-all duration-200 ${
        isCompleted
          ? "border-border/40 bg-muted/20 opacity-80"
          : isArchived
          ? "border-dashed border-border/60 bg-muted/10 opacity-75"
          : todo.priority === "urgent"
          ? "border-red-500/40 bg-card hover:border-red-500/60 shadow-xs"
          : "border-border/70 bg-card hover:border-primary/40 shadow-xs"
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Bulk select checkbox */}
        {onSelectToggle && (
          <div className="pt-0.5 opacity-40 group-hover:opacity-100 transition-opacity">
            <Checkbox
              checked={isSelected}
              onCheckedChange={onSelectToggle}
              aria-label="Select task"
              className="size-4"
            />
          </div>
        )}

        {/* Status Toggle Button / Checkbox */}
        <button
          type="button"
          disabled={isToggling || isArchived}
          onClick={handleToggle}
          className={`flex size-5 shrink-0 items-center justify-center rounded-md border transition-all mt-0.5 ${
            isCompleted
              ? "border-emerald-500 bg-emerald-500 text-white"
              : "border-muted-foreground/40 hover:border-primary hover:bg-primary/10"
          } ${isToggling ? "opacity-50 cursor-wait" : ""}`}
        >
          {isCompleted && <CheckCircle2 className="size-3.5 stroke-[3]" />}
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <h3
                className={`text-sm font-semibold tracking-tight transition-all ${
                  isCompleted
                    ? "line-through text-muted-foreground font-normal"
                    : "text-foreground"
                }`}
              >
                {todo.title}
              </h3>
              {todo.description && (
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {todo.description}
                </p>
              )}
            </div>

            {/* Actions Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger
                className="flex size-7 items-center justify-center rounded-lg border border-transparent hover:border-border/60 hover:bg-muted text-muted-foreground transition-all cursor-pointer opacity-70 group-hover:opacity-100 -mr-2 -mt-1"
                aria-label="Task options"
              >
                <MoreVertical className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44 text-xs">
                <DropdownMenuItem onClick={() => onEdit(todo)} className="gap-2 text-xs">
                  <Edit className="size-3.5" />
                  <span>Edit Details</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleToggle} className="gap-2 text-xs">
                  <CheckCircle2 className="size-3.5 text-emerald-500" />
                  <span>{isCompleted ? "Mark Pending" : "Mark Complete"}</span>
                </DropdownMenuItem>
                {onViewActivity && (
                  <DropdownMenuItem onClick={onViewActivity} className="gap-2 text-xs">
                    <Zap className="size-3.5 text-amber-500" />
                    <span>View Audit Diff</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => onDelete(todo.id)}
                  className="gap-2 text-xs text-red-600 focus:text-red-600 dark:text-red-400"
                >
                  <Trash2 className="size-3.5" />
                  <span>Delete Task</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Badges & Metadata */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2">
            {getPriorityBadge(todo.priority)}

            {/* Status Badge */}
            {todo.status === "in_progress" && (
              <Badge variant="outline" className="border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400 text-[10px] px-2 py-0">
                In Progress
              </Badge>
            )}

            {isArchived && (
              <Badge variant="secondary" className="text-[10px] px-2 py-0 gap-1">
                <Archive className="size-2.5" /> Archived
              </Badge>
            )}

            {/* Overdue alert computed by Postgres View */}
            {todo.is_overdue && (
              <Badge className="bg-red-500 text-white text-[10px] font-bold px-2 py-0 gap-1 shadow-xs">
                <AlertTriangle className="size-2.5" />
                Overdue ({Math.abs(todo.days_until_due ?? 0)}d)
              </Badge>
            )}

            {/* Due Date */}
            {todo.due_date && !todo.is_overdue && (
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <Calendar className="size-3" />
                <span>Due {formatDueDate(todo.due_date)}</span>
              </span>
            )}

            {/* Activity Count Chip (from Postgres Audit Trigger) */}
            {(todo.activity_count ?? 0) > 0 && (
              <button
                type="button"
                onClick={onViewActivity}
                className="flex items-center gap-1 rounded-full bg-muted/60 hover:bg-muted px-2 py-0.5 text-[10px] text-muted-foreground transition-colors"
                title="Events recorded by Postgres trigger"
              >
                <Zap className="size-2.5 text-amber-500" />
                <span>{todo.activity_count} logs</span>
              </button>
            )}
          </div>

          {/* Tags Chips (Stored as Postgres text[] array) */}
          {todo.tags && todo.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 pt-1.5">
              {todo.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
