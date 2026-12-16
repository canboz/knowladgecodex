import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

export const knowledgeBases = pgTable(
  "knowledge_bases",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    // Clerk IDs are strings (for example, user_...), not PostgreSQL UUIDs.
    // Set this from the authenticated server session, never from client input.
    userId: text("user_id").notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("knowledge_bases_user_id_created_at_idx").on(table.userId, table.createdAt.desc()),
    check("knowledge_bases_user_id_not_blank", sql`${table.userId} ~ '[^[:space:]]'`),
    check("knowledge_bases_title_not_blank", sql`${table.title} ~ '[^[:space:]]'`),
  ],
);

export type KnowledgeBase = typeof knowledgeBases.$inferSelect;
export type NewKnowledgeBase = typeof knowledgeBases.$inferInsert;
