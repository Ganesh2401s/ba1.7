import fs from "fs";
import path from "path";
import { config } from "dotenv";
import { Pool } from "@neondatabase/serverless";

// Load environment variables
config({
  path: process.env.NODE_ENV === "production" ? ".env.production" : ".env.local",
});

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error("❌ Error: DATABASE_URL is not defined in .env.local or .env.production");
  process.exit(1);
}

async function applySql() {
  const sqlFilePath = path.join(process.cwd(), "database", "neon_helpers.sql");

  if (!fs.existsSync(sqlFilePath)) {
    console.error(`❌ Error: SQL file not found at ${sqlFilePath}`);
    process.exit(1);
  }

  const sqlContent = fs.readFileSync(sqlFilePath, "utf8");

  console.log("🚀 Connecting to Neon PostgreSQL database...");
  const pool = new Pool({ connectionString: databaseUrl });

  try {
    console.log("📄 Applying functions, views, triggers, and enums from neon_helpers.sql...");
    await pool.query(sqlContent);
    console.log("✅ Successfully applied all enums, triggers, views, and functions to Neon!");
    console.log("🔍 You can now see them in your Neon Console under Tables, Views, and Functions.");
  } catch (error) {
    console.error("❌ Failed to apply SQL:", error);
  } finally {
    await pool.end();
  }
}

applySql();
