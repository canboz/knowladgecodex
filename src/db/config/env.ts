import { z } from "zod";

const databaseUrlSchema = z.url().refine((value) => {
  const url = new URL(value);
  return (
    ["postgres:", "postgresql:"].includes(url.protocol) &&
    Boolean(url.hostname && url.username && url.password) &&
    url.pathname.length > 1
  );
});

// Shared by server code and Drizzle Kit. Never include the URL in error output.
export function getDatabaseUrl(): string {
  const result = databaseUrlSchema.safeParse(process.env.DATABASE_URL?.trim());

  if (!result.success) {
    throw new Error(
      "DATABASE_URL is missing or invalid. Set a PostgreSQL connection string for your Neon development database in .env.local.",
    );
  }

  return result.data;
}
