import type { Metadata } from "next";
import { PostgresDocsView } from "@/components/custom/postgres/postgres-docs-view";

export const metadata: Metadata = {
  title: "PostgreSQL Architecture | Functions, Views, Triggers & Indexes",
  description:
    "Interactive documentation of the Neon PostgreSQL enums, enhanced columns, GIN & composite indexes, triggers, views, and stored functions powering this application.",
};

export default function PostgresPage() {
  return <PostgresDocsView />;
}
