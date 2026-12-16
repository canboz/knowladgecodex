import { loadEnvConfig } from "@next/env";
import { sql } from "drizzle-orm";
import { getDb } from "../src/db";
import { getDatabaseUrl } from "../src/db/config/env";

async function main() {
  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

  // Validate separately so configuration errors are useful and never leak a URL.
  getDatabaseUrl();

  try {
    const result = await getDb().execute<{ connected: number }>(sql`select 1 as connected`);

    if (result.rows[0]?.connected !== 1) {
      throw new Error("Unexpected database response");
    }
  } catch {
    // Driver errors may contain connection details, so don't print the raw error.
    throw new Error(
      "Database connection check failed. Verify the development DATABASE_URL, credentials, and network access. No schema or data changes were requested.",
    );
  }

  console.log("Database connection verified through Drizzle and the Neon HTTP driver (SELECT 1). No schema or data changes were made.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Database connection check failed.");
  process.exitCode = 1;
});
