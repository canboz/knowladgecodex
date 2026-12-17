import "server-only";

import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { knowledgeBases, notes } from "@/db/schema";

// Apply the account-wide oldest-first window BEFORE filtering for a knowledge base.
// UUID order breaks timestamp ties deterministically and remains stable after edits.
export function accessibleNoteIds(userId: string, limit: number | null) {
  const query = getDb().select({ id: notes.id }).from(notes)
    .innerJoin(knowledgeBases, eq(notes.knowledgeBaseId, knowledgeBases.id))
    .where(eq(knowledgeBases.userId, userId))
    .orderBy(asc(notes.createdAt), asc(notes.id));
  return limit === null ? query : query.limit(limit);
}
