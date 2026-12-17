import "server-only";

import { and, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { knowledgeBases, notes } from "@/db/schema";
import type { CreateNoteInput, UpdateNoteInput } from "@/schemas/note";

export async function deleteOwnedNote(userId: string, noteId: string) {
  const db = getDb();
  // Ownership and deletion share one statement so unauthorized notes cannot be removed.
  const [deleted] = await db.delete(notes).where(and(
    eq(notes.id, noteId),
    inArray(notes.knowledgeBaseId, db.select({ id: knowledgeBases.id }).from(knowledgeBases).where(eq(knowledgeBases.userId, userId))),
  )).returning({ id: notes.id, knowledgeBaseId: notes.knowledgeBaseId });
  return deleted ?? null;
}

export async function updateOwnedNote(userId: string, input: UpdateNoteInput) {
  const db = getDb();
  // Authorize the parent within the UPDATE; never trust a client-supplied owner.
  const [updated] = await db.update(notes).set({ question: input.question, answer: input.answer })
    .where(and(
      eq(notes.id, input.noteId),
      inArray(notes.knowledgeBaseId, db.select({ id: knowledgeBases.id }).from(knowledgeBases).where(eq(knowledgeBases.userId, userId))),
    ))
    .returning({ id: notes.id, knowledgeBaseId: notes.knowledgeBaseId });
  return updated ?? null;
}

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
