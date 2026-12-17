import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// A durable per-user cooldown shared by every app instance. Failed attempts count.
export const aiNoteGeneration = pgTable("ai_note_generation", {
  userId: text("user_id").primaryKey(),
  token: uuid("token").notNull(),
  nextAllowedAt: timestamp("next_allowed_at", { withTimezone: true }).notNull(),
});
