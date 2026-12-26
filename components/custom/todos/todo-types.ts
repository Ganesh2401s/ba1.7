export type TodoPriority = "low" | "medium" | "high" | "urgent";
export type TodoStatus = "pending" | "in_progress" | "completed" | "archived";

export interface TodoItem {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  status: TodoStatus;
  priority: TodoPriority;
  due_date: string | null;
  completed_at: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
  is_overdue?: boolean;
  days_until_due?: number | null;
  activity_count?: number;
  user_name?: string;
  user_email?: string;
  username?: string | null;
}

export interface TodoActivityLog {
  log_id: string;
  todo_id: string | null;
  user_id: string;
  user_name?: string;
  user_email?: string;
  action: string;
  details: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  created_at: string;
  todo_title?: string;
}

export interface TodoDashboardMetrics {
  total_todos: number;
  completed_count: number;
  pending_count: number;
  in_progress_count: number;
  archived_count: number;
  overdue_count: number;
  completion_rate: number;
  urgent_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
  last_todo_activity: string | null;
}

export interface TodoDashboardData {
  user_id: string;
  metrics: TodoDashboardMetrics;
  recent_activities: Array<{
    log_id: string;
    action: string;
    details: string;
    created_at: string;
    todo_title: string;
  }>;
  overdue_items: Array<{
    id: string;
    title: string;
    priority: TodoPriority;
    status: TodoStatus;
    due_date: string;
  }>;
}

export interface TodoFilterParams {
  query: string;
  status: string;
  priority: string;
  tag: string;
}
