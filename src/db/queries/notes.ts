import "server-only";

import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { knowledgeBases, notes } from "@/db/schema";
import type { CreateNoteInput } from "@/schemas/note";

export async function insertOwnedNote(userId: string, input: CreateNoteInput) {
  const db = getDb();
  // Check ownership within the insertion so an unauthorized base never receives a note.
  const [created] = await db.insert(notes).select(
    db.select({
      id: sql<string>`gen_random_uuid()`.as("id"),
      knowledgeBaseId: knowledgeBases.id,
      question: sql<string>`${input.question}`.as("question"),
      answer: sql<string>`${input.answer}`.as("answer"),
      createdAt: sql<Date>`now()`.as("created_at"),
      updatedAt: sql<Date>`now()`.as("updated_at"),
    }).from(knowledgeBases).where(and(
      eq(knowledgeBases.id, input.knowledgeBaseId),
      eq(knowledgeBases.userId, userId),
    )),
  ).returning({ id: notes.id });
  return created ?? null;
}
