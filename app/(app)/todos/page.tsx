import type { Metadata } from "next";
import { TodoBoard } from "@/components/custom/todos/todo-board";

export const metadata: Metadata = {
  title: "Tasks & Workflows | Advanced PostgreSQL Powered",
  description:
    "A full-featured task management application leveraging PostgreSQL views, stored functions, audit triggers, and GIN array indexing on Neon.",
};

export default function TodosPage() {
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-background">
      <TodoBoard />
    </main>
  );
}
