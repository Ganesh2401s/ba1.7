"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Search,
  Filter,
  RefreshCw,
  Archive,
  CheckCircle2,
  Trash2,
  Zap,
  Tag,
  ListTodo,
  Layers,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";
import { TodoStatsBar } from "./todo-stats-bar";
import { TodoItemCard } from "./todo-item-card";
import { TodoFormDialog } from "./todo-form-dialog";
import { TodoActivityDrawer } from "./todo-activity-drawer";
import { PostgresArchitectureModal } from "./postgres-architecture-modal";
import {
  TodoItem,
  TodoPriority,
  TodoStatus,
  TodoDashboardData,
  TodoActivityLog,
} from "./todo-types";

export function TodoBoard() {
  const queryClient = useQueryClient();

  // Search & filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [selectedTag, setSelectedTag] = useState("");

  // Modals & Drawers
  const [formOpen, setFormOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<TodoItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // 1. Fetch Dashboard Analytics (PostgreSQL JSONB function get_user_todo_dashboard)
  const { data: dashboardRes, isLoading: isDashboardLoading } = useQuery<{
    success: boolean;
    postgresFeature: string;
    data: TodoDashboardData;
  }>({
    queryKey: ["todo-dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/todos/dashboard");
      if (!res.ok) throw new Error("Failed to fetch dashboard");
      return res.json();
    },
    refetchInterval: 15000,
  });

  // 2. Fetch Todos List (PostgreSQL search_todos function)
  const {
    data: todosRes,
    isLoading: isTodosLoading,
    refetch: refetchTodos,
  } = useQuery<{
    success: boolean;
    postgresFeature: string;
    count: number;
    data: TodoItem[];
  }>({
    queryKey: ["todos-list", searchQuery, statusFilter, priorityFilter, selectedTag],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchQuery) params.set("q", searchQuery);
      if (statusFilter && statusFilter !== "all") params.set("status", statusFilter);
      if (priorityFilter && priorityFilter !== "all") params.set("priority", priorityFilter);
      if (selectedTag) params.set("tag", selectedTag);

      const res = await fetch(`/api/todos?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch todos");
      return res.json();
    },
  });

  // 3. Fetch Activity Stream (PostgreSQL Trigger Audit View)
  const { data: activityRes, isLoading: isActivityLoading } = useQuery<{
    success: boolean;
    postgresFeature: string;
    data: TodoActivityLog[];
  }>({
    queryKey: ["todo-activities"],
    queryFn: async () => {
      const res = await fetch("/api/todos/view/activity?limit=40");
      if (!res.ok) throw new Error("Failed to fetch activities");
      return res.json();
    },
  });

  // Invalidate queries helper
  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["todos-list"] });
    queryClient.invalidateQueries({ queryKey: ["todo-dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["todo-activities"] });
  };

  // Mutation: Create or Update Todo
  const saveMutation = useMutation({
    mutationFn: async (data: {
      title: string;
      description: string | null;
      priority: TodoPriority;
      status: TodoStatus;
      dueDate: string | null;
      tags: string[];
    }) => {
      if (editingTodo) {
        const res = await fetch(`/api/todos/${editingTodo.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Update failed");
        return json;
      } else {
        const res = await fetch("/api/todos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Creation failed");
        return json;
      }
    },
    onSuccess: (data) => {
      invalidateAll();
      toast.add({
        title: editingTodo ? "Task updated in PostgreSQL" : "Task created in PostgreSQL",
        description: data?.postgresFeature || "Executed with triggers and validation.",
      });
      setEditingTodo(null);
    },
    onError: (err: any) => {
      toast.add({
        title: "Database constraint error",
        description: err.message,
      });
    },
  });

  // Mutation: Toggle Status (Function toggle_todo_status())
  const toggleMutation = useMutation({
    mutationFn: async (todoId: string) => {
      const res = await fetch(`/api/todos/${todoId}/toggle`, {
        method: "PATCH",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Toggle failed");
      return json;
    },
    onSuccess: (data) => {
      invalidateAll();
      toast.add({
        title: "Status flipped atomically",
        description: `⚡ ${data.postgresFeature}: completed_at auto-calculated.`,
      });
    },
    onError: (err: any) => {
      toast.add({
        title: "Failed to update status",
        description: err.message,
      });
    },
  });

  // Mutation: Delete Todo (Fires DELETE trigger)
  const deleteMutation = useMutation({
    mutationFn: async (todoId: string) => {
      const res = await fetch(`/api/todos/${todoId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Delete failed");
      return json;
    },
    onSuccess: () => {
      invalidateAll();
      toast.add({
        title: "Task deleted",
        description: "Postgres AFTER DELETE trigger archived snapshot to audit log.",
      });
    },
    onError: (err: any) => {
      toast.add({
        title: "Failed to delete task",
        description: err.message,
      });
    },
  });

  // Mutation: Batch Update Status (Postgres UUID[] ANY())
  const batchStatusMutation = useMutation({
    mutationFn: async ({
      ids,
      status,
    }: {
      ids: string[];
      status: TodoStatus;
    }) => {
      const res = await fetch("/api/todos/batch-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Batch update failed");
      return json;
    },
    onSuccess: (data) => {
      invalidateAll();
      setSelectedIds([]);
      toast.add({
        title: `Updated ${data.updatedCount} tasks in bulk`,
        description: "Executed batch_update_todo_status() with Postgres array.",
      });
    },
    onError: (err: any) => {
      toast.add({
        title: "Batch update failed",
        description: err.message,
      });
    },
  });

  // Mutation: Archive Completed
  const archiveCompletedMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/todos/archive-completed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ daysOld: 0 }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Archive failed");
      return json;
    },
    onSuccess: (data) => {
      invalidateAll();
      toast.add({
        title: `Archived ${data.archivedCount} completed tasks`,
        description: "Executed archive_completed_todos() stored function.",
      });
    },
  });

  // Seed sample data helper
  const seedSampleTasks = async () => {
    const samples = [
      {
        title: "Deploy PostgreSQL Schema & Triggers",
        description: "Verify update triggers, status transitions, and audit logging on Neon",
        priority: "urgent" as TodoPriority,
        status: "completed" as TodoStatus,
        dueDate: new Date(Date.now() - 86400000).toISOString(),
        tags: ["postgres", "neon", "schema"],
      },
      {
        title: "Test GIN Indexes on text[] Array Column",
        description: "Measure array containment query speed using tags @> ARRAY['sql']",
        priority: "high" as TodoPriority,
        status: "in_progress" as TodoStatus,
        dueDate: new Date(Date.now() + 86400000 * 2).toISOString(),
        tags: ["database", "indexes", "performance"],
      },
      {
        title: "Audit Log Inspection & JSON Diff Check",
        description: "Check automatic old_data and new_data snapshots recorded by triggers",
        priority: "medium" as TodoPriority,
        status: "pending" as TodoStatus,
        dueDate: new Date(Date.now() + 86400000 * 4).toISOString(),
        tags: ["audit", "triggers", "jsonb"],
      },
      {
        title: "Refactor Analytics with todo_analytics_view",
        description: "Leverage PostgreSQL views to aggregate completion rates without app-level computation",
        priority: "low" as TodoPriority,
        status: "pending" as TodoStatus,
        dueDate: new Date(Date.now() + 86400000 * 7).toISOString(),
        tags: ["views", "analytics"],
      },
    ];

    try {
      for (const s of samples) {
        await fetch("/api/todos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(s),
        });
      }
      invalidateAll();
      toast.add({ title: "Created 4 sample tasks with tags & priorities!" });
    } catch {
      toast.add({ title: "Failed to seed sample tasks" });
    }
  };

  const todos = todosRes?.data ?? [];
  const metrics = dashboardRes?.data?.metrics;
  const activities = activityRes?.data ?? [];

  // Extract all unique tags across existing todos for filter pills
  const allTags = Array.from(
    new Set(todos.flatMap((t) => t.tags || []))
  );

  const handleSelectToggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === todos.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(todos.map((t) => t.id));
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 border-b border-border/60 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ListTodo className="size-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Advanced PostgreSQL Tasks
              </h1>
            </div>
          </div>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Powered by Neon PostgreSQL with stored functions, computed views, real-time audit triggers & GIN array indexing.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* PostgreSQL Architecture Modal */}
          <PostgresArchitectureModal />

          {/* Activity Drawer */}
          <TodoActivityDrawer
            activities={activities}
            isLoading={isActivityLoading}
          />

          {/* New Task Button */}
          <Button
            size="sm"
            onClick={() => {
              setEditingTodo(null);
              setFormOpen(true);
            }}
            className="gap-1.5 font-medium shadow-sm shadow-primary/20"
          >
            <Plus className="size-4" />
            <span>New Task</span>
          </Button>
        </div>
      </div>

      {/* Metrics Bar (Postgres Views) */}
      <TodoStatsBar metrics={metrics} isLoading={isDashboardLoading} />

      {/* Filter & Search Bar */}
      <div className="space-y-3 rounded-xl border border-border/60 bg-card p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search tasks (handled by Postgres ILIKE)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 text-xs h-9"
            />
          </div>

          {/* Filters Row */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Priority Filter */}
            <Select
              value={priorityFilter}
              onValueChange={(val) => setPriorityFilter(val || "all")}
            >
              <SelectTrigger className="w-[130px] h-9 text-xs">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">
                  All Priorities
                </SelectItem>
                <SelectItem value="urgent" className="text-xs text-red-500 font-semibold">
                  🔴 Urgent
                </SelectItem>
                <SelectItem value="high" className="text-xs text-orange-500 font-semibold">
                  🟠 High
                </SelectItem>
                <SelectItem value="medium" className="text-xs text-amber-500 font-medium">
                  🟡 Medium
                </SelectItem>
                <SelectItem value="low" className="text-xs text-blue-500 font-medium">
                  🔵 Low
                </SelectItem>
              </SelectContent>
            </Select>

            {/* Archive Completed Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => archiveCompletedMutation.mutate()}
              disabled={archiveCompletedMutation.isPending || (metrics?.completed_count ?? 0) === 0}
              className="h-9 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              title="Bulk archive completed tasks via PostgreSQL stored function"
            >
              <Archive className="size-3.5" />
              <span>Archive Done</span>
            </Button>

            {/* Refresh */}
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              onClick={() => {
                refetchTodos();
                toast.add({ title: "Refreshed from PostgreSQL database" });
              }}
              title="Refresh queries"
            >
              <RefreshCw className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* Status Tabs & Tag Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1 border-t border-border/40">
          <Tabs
            value={statusFilter}
            onValueChange={setStatusFilter}
            className="w-auto"
          >
            <TabsList className="h-8 p-0.5 bg-muted/60">
              <TabsTrigger value="all" className="text-[11px] h-7 px-3">
                All ({metrics?.total_todos ?? todos.length})
              </TabsTrigger>
              <TabsTrigger value="pending" className="text-[11px] h-7 px-3">
                Pending ({metrics?.pending_count ?? 0})
              </TabsTrigger>
              <TabsTrigger value="in_progress" className="text-[11px] h-7 px-3">
                In Progress ({metrics?.in_progress_count ?? 0})
              </TabsTrigger>
              <TabsTrigger value="completed" className="text-[11px] h-7 px-3">
                Completed ({metrics?.completed_count ?? 0})
              </TabsTrigger>
              <TabsTrigger value="archived" className="text-[11px] h-7 px-3">
                Archived ({metrics?.archived_count ?? 0})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Tag Filter Pills (Postgres GIN Index query) */}
          {allTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] text-muted-foreground mr-1 flex items-center gap-1">
                <Tag className="size-2.5" /> GIN Tag:
              </span>
              {selectedTag && (
                <button
                  type="button"
                  onClick={() => setSelectedTag("")}
                  className="rounded-md bg-primary text-primary-foreground px-2 py-0.5 text-[10px] font-medium"
                >
                  #{selectedTag} ✕
                </button>
              )}
              {allTags.map((tag) => {
                if (tag === selectedTag) return null;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(tag)}
                    className="rounded-md bg-muted/50 hover:bg-muted px-2 py-0.5 text-[10px] text-muted-foreground transition-colors"
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Floating Batch Actions Bar (when tasks are selected) */}
      {selectedIds.length > 0 && (
        <div className="sticky bottom-6 z-30 flex items-center justify-between rounded-xl border border-primary/30 bg-background/95 backdrop-blur-md px-4 py-2.5 shadow-lg shadow-primary/10">
          <div className="flex items-center gap-2">
            <Badge variant="default" className="text-xs">
              {selectedIds.length} selected
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSelectAll}
              className="text-xs h-7 px-2"
            >
              {selectedIds.length === todos.length ? "Deselect All" : "Select All"}
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                batchStatusMutation.mutate({
                  ids: selectedIds,
                  status: "completed",
                })
              }
              disabled={batchStatusMutation.isPending}
              className="text-xs h-8 gap-1 border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10"
            >
              <CheckCircle2 className="size-3.5" />
              <span>Mark Completed</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                batchStatusMutation.mutate({
                  ids: selectedIds,
                  status: "pending",
                })
              }
              disabled={batchStatusMutation.isPending}
              className="text-xs h-8 gap-1"
            >
              <span>Mark Pending</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                batchStatusMutation.mutate({
                  ids: selectedIds,
                  status: "archived",
                })
              }
              disabled={batchStatusMutation.isPending}
              className="text-xs h-8 gap-1"
            >
              <Archive className="size-3.5" />
              <span>Archive</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedIds([])}
              className="text-xs h-8"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Todo Items Grid */}
      {isTodosLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-32 rounded-xl border border-border/40 bg-card/50 p-4 animate-pulse"
            />
          ))}
        </div>
      ) : todos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-card/30 p-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-3">
            <Sparkles className="size-6" />
          </div>
          <h3 className="text-base font-bold text-foreground">
            No tasks found
          </h3>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            {searchQuery || statusFilter !== "all" || priorityFilter !== "all" || selectedTag
              ? "No tasks match your active PostgreSQL search criteria."
              : "Your PostgreSQL database is ready. Seed sample tasks or create your first task!"}
          </p>
          <div className="mt-5 flex gap-2">
            <Button
              size="sm"
              onClick={() => {
                setEditingTodo(null);
                setFormOpen(true);
              }}
              className="gap-1.5 text-xs"
            >
              <Plus className="size-3.5" />
              <span>Create Task</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={seedSampleTasks}
              className="gap-1.5 text-xs border-primary/30 text-primary hover:bg-primary/5"
            >
              <Zap className="size-3.5" />
              <span>Seed Sample Data</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {todos.map((todo) => (
            <TodoItemCard
              key={todo.id}
              todo={todo}
              isSelected={selectedIds.includes(todo.id)}
              onSelectToggle={() => handleSelectToggle(todo.id)}
              onStatusToggle={async (id) => {
                await toggleMutation.mutateAsync(id);
              }}
              onEdit={(t) => {
                setEditingTodo(t);
                setFormOpen(true);
              }}
              onDelete={async (id) => {
                await deleteMutation.mutateAsync(id);
              }}
              onViewActivity={() => {
                // Open activity drawer via query
                queryClient.invalidateQueries({ queryKey: ["todo-activities"] });
              }}
            />
          ))}
        </div>
      )}

      {/* Form Dialog (Create / Edit) */}
      <TodoFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        initialData={editingTodo}
        onSubmit={async (data) => {
          await saveMutation.mutateAsync(data);
        }}
        isSubmitting={saveMutation.isPending}
      />
    </div>
  );
}
