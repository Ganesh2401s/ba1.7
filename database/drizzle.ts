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