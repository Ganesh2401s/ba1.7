import { drizzle } from "drizzle-orm/neon-serverless"
import { Pool } from "@neondatabase/serverless"
import { authRelations } from "./schema/auth-schema"
import { env } from "@/lib/env"
import { appRelations } from "./schema/app-schema";

const client = new Pool({ connectionString: env.DATABASE_URL })

export const db = drizzle({
  client,
  relations: {...appRelations, ...authRelations},
  // logger: true,
})

export function extractRows<T = Record<string, unknown>>(
  result: Awaited<ReturnType<typeof db.execute>>
): T[] {
  const res = Array.isArray(result) ? result[0] : result;
  return (res?.rows ?? []) as T[];
}