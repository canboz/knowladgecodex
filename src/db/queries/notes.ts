import "server-only";

import { and, count, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { knowledgeBases, notes } from "@/db/schema";
import type { CreateNoteInput, UpdateNoteInput } from "@/schemas/note";
import { accessibleNoteIds } from "@/db/queries/note-access";

export async function deleteOwnedNote(userId: string, noteId: string) {
  const db = getDb();
  // Ownership and deletion share one statement so unauthorized notes cannot be removed.
  const [deleted] = await db.delete(notes).where(and(
    eq(notes.id, noteId),
    inArray(notes.knowledgeBaseId, db.select({ id: knowledgeBases.id }).from(knowledgeBases).where(eq(knowledgeBases.userId, userId))),
  )).returning({ id: notes.id, knowledgeBaseId: notes.knowledgeBaseId });
  return deleted ?? null;
}

export async function updateOwnedNote(userId: string, input: UpdateNoteInput, limit: number | null) {
  const db = getDb();
  // Authorize the parent within the UPDATE; never trust a client-supplied owner.
  const [updated] = await db.update(notes).set({ question: input.question, answer: input.answer })
    .where(and(
      eq(notes.id, input.noteId),
      inArray(notes.id, accessibleNoteIds(userId, limit)),
      inArray(notes.knowledgeBaseId, db.select({ id: knowledgeBases.id }).from(knowledgeBases).where(eq(knowledgeBases.userId, userId))),
    ))
    .returning({ id: notes.id, knowledgeBaseId: notes.knowledgeBaseId });
  return updated ?? null;
}

export async function countNotesForUser(userId: string) {
  const [result] = await getDb().select({ total: count(notes.id) }).from(notes)
    .innerJoin(knowledgeBases, eq(notes.knowledgeBaseId, knowledgeBases.id))
    .where(eq(knowledgeBases.userId, userId));
  return result?.total ?? 0;
}

export async function insertOwnedNote(userId: string, input: CreateNoteInput, limit: number | null): Promise<{ id: string } | "LIMIT_REACHED" | null> {
  const db = getDb();
  const ownedBases = db.select({ id: knowledgeBases.id }).from(knowledgeBases).where(eq(knowledgeBases.userId, userId));
  const total = db.select({ total: count(notes.id) }).from(notes).where(inArray(notes.knowledgeBaseId, ownedBases));
  // Check ownership within the insertion so an unauthorized base never receives a note.
  const insert = db.insert(notes).select(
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
      limit === null ? undefined : sql`(${total}) < ${limit}`,
    )),
  ).returning({ id: notes.id });
  if (limit === null) {
    const [created] = await insert;
    return created ?? null;
  }
  // Neon HTTP batch is one transaction. The next statement takes a fresh READ COMMITTED
  // snapshot after the per-user lock, so simultaneous Free requests cannot exceed the cap.
  const [, , created, owned] = await db.batch([
    db.execute(sql`set transaction isolation level read committed`),
    db.execute(sql`select pg_advisory_xact_lock(hashtextextended(${userId}, 0))`),
    insert,
    db.select({ id: knowledgeBases.id }).from(knowledgeBases).where(and(eq(knowledgeBases.id, input.knowledgeBaseId), eq(knowledgeBases.userId, userId))),
  ]);
  return created[0] ?? (owned.length ? "LIMIT_REACHED" as const : null);
}
