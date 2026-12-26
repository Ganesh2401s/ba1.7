"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { X, Plus, Sparkles, Calendar, Tag, ShieldAlert } from "lucide-react";
import { TodoItem, TodoPriority, TodoStatus } from "./todo-types";

export function TodoFormDialog({
  open,
  onOpenChange,
  initialData,
  onSubmit,
  isSubmitting,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: TodoItem | null;
  onSubmit: (data: {
    title: string;
    description: string | null;
    priority: TodoPriority;
    status: TodoStatus;
    dueDate: string | null;
    tags: string[];
  }) => Promise<void>;
  isSubmitting?: boolean;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TodoPriority>("medium");
  const [status, setStatus] = useState<TodoStatus>("pending");
  const [dueDate, setDueDate] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || "");
      setDescription(initialData.description || "");
      setPriority(initialData.priority || "medium");
      setStatus(initialData.status || "pending");
      if (initialData.due_date) {
        try {
          const d = new Date(initialData.due_date);
          setDueDate(d.toISOString().slice(0, 16));
        } catch {
          setDueDate("");
        }
      } else {
        setDueDate("");
      }
      setTags(initialData.tags || []);
    } else {
      setTitle("");
      setDescription("");
      setPriority("medium");
      setStatus("pending");
      setDueDate("");
      setTags([]);
    }
    setError(null);
  }, [initialData, open]);

  const handleAddTag = () => {
    const cleaned = tagInput.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (cleaned && !tags.includes(cleaned)) {
      setTags([...tags, cleaned]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Task title cannot be empty (enforced by PostgreSQL trigger)");
      return;
    }

    try {
      setError(null);
      await onSubmit({
        title: title.trim(),
        description: description.trim() || null,
        priority,
        status,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        tags,
      });
      onOpenChange(false);
    } catch (err: any) {
      setError(err?.message || "Failed to save todo");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-6">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="size-4" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                {initialData ? "Edit Task" : "Create New Task"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Processed via PostgreSQL stored functions and guarded by triggers.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
            <ShieldAlert className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="todo-title" className="text-xs font-semibold">
              Task Title <span className="text-red-500">*</span>
            </Label>
            <Input
              id="todo-title"
              placeholder="e.g. Implement PostgreSQL GIN Indexes"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="text-sm"
              autoFocus
            />
            <p className="text-[10px] text-muted-foreground">
              Trigger <code className="text-primary font-mono">trg_users_todos_sanitize</code> will automatically trim whitespace.
            </p>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="todo-desc" className="text-xs font-semibold">
              Description (Optional)
            </Label>
            <Textarea
              id="todo-desc"
              placeholder="Add key notes, acceptance criteria, or context..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="text-xs resize-none"
            />
          </div>

          {/* Priority & Status Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Priority</Label>
              <Select
                value={priority}
                onValueChange={(val) => setPriority((val as TodoPriority) || "medium")}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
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
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Status</Label>
              <Select
                value={status}
                onValueChange={(val) => setStatus((val as TodoStatus) || "pending")}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending" className="text-xs">
                    ⏳ Pending
                  </SelectItem>
                  <SelectItem value="in_progress" className="text-xs">
                    🔄 In Progress
                  </SelectItem>
                  <SelectItem value="completed" className="text-xs">
                    ✅ Completed
                  </SelectItem>
                  <SelectItem value="archived" className="text-xs">
                    📦 Archived
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Due Date */}
          <div className="space-y-1.5">
            <Label htmlFor="todo-due" className="text-xs font-semibold flex items-center gap-1.5">
              <Calendar className="size-3.5 text-muted-foreground" />
              <span>Due Date (Optional)</span>
            </Label>
            <Input
              id="todo-due"
              type="datetime-local"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="text-xs h-9"
            />
            <p className="text-[10px] text-muted-foreground">
              PostgreSQL view automatically computes <code className="text-primary font-mono">is_overdue</code> and <code className="text-primary font-mono">days_until_due</code>.
            </p>
          </div>

          {/* Tags (Postgres text[] array + GIN index) */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold flex items-center gap-1.5">
              <Tag className="size-3.5 text-muted-foreground" />
              <span>Tags (PostgreSQL text[] with GIN Index)</span>
            </Label>
            <div className="flex gap-2">
              <Input
                placeholder="e.g. backend, postgres, urgent"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                className="text-xs h-8"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddTag}
                className="h-8 px-2.5 text-xs gap-1"
              >
                <Plus className="size-3" />
                <span>Add</span>
              </Button>
            </div>

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="gap-1 px-2 py-0.5 text-[11px] font-normal"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <DialogFooter className="pt-2 sm:justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="gap-1.5"
            >
              {isSubmitting ? "Executing in Postgres..." : initialData ? "Save Changes" : "Create Task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
