import "server-only";

import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { getDatabaseUrl } from "./env";
import * as schema from "../schema";

let database: NeonHttpDatabase<typeof schema> | undefined;

export function getDb(): NeonHttpDatabase<typeof schema> {
  // Lazy initialization lets public pages build without database credentials.
  // The HTTP driver does not keep a TCP connection or need a connection pool.
  database ??= drizzle(neon(getDatabaseUrl()), { schema });
  return database;
}
