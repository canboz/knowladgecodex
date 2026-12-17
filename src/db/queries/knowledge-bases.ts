import "server-only";

import { and, count, desc, eq, inArray, notInArray } from "drizzle-orm";
import { accessibleNoteIds } from "@/db/queries/note-access";
import { getDb } from "@/db";
import { knowledgeBases, notes, type NewKnowledgeBase } from "@/db/schema";
import type { KnowledgeBaseDashboard, KnowledgeBaseDetails } from "@/types/knowledge-base";

export async function selectOwnedKnowledgeBaseDetails(userId: string, knowledgeBaseId: string, limit: number | null): Promise<KnowledgeBaseDetails | null> {
  const db = getDb();
  const result = await db.query.knowledgeBases.findFirst({
    columns: { id: true, title: true, description: true, createdAt: true, updatedAt: true },
    where: and(eq(knowledgeBases.id, knowledgeBaseId), eq(knowledgeBases.userId, userId)),
  });
  if (!result) return null;
  const visibleNotes = await db.select().from(notes).where(and(
    eq(notes.knowledgeBaseId, knowledgeBaseId), inArray(notes.id, accessibleNoteIds(userId, limit)),
  )).orderBy(desc(notes.createdAt), desc(notes.id));
  // Restricted content is never retrieved, rendered, or serialized to a Client Component.
  const restrictedNotes = limit === null ? [] : await db.select({ id: notes.id, createdAt: notes.createdAt }).from(notes).where(and(
    eq(notes.knowledgeBaseId, knowledgeBaseId), notInArray(notes.id, accessibleNoteIds(userId, limit)),
  )).orderBy(desc(notes.createdAt), desc(notes.id));
  return { ...result, notes: visibleNotes, restrictedNotes };
}

export async function insertKnowledgeBase(values: Pick<NewKnowledgeBase, "userId" | "title" | "description">) {
  const [created] = await getDb().insert(knowledgeBases).values(values).returning({ id: knowledgeBases.id });
  if (!created) throw new Error("Knowledge base creation returned no row.");
  return created;
}

export async function updateOwnedKnowledgeBase(userId: string, knowledgeBaseId: string, values: Pick<NewKnowledgeBase, "title" | "description">) {
  const [updated] = await getDb().update(knowledgeBases).set(values)
    .where(and(eq(knowledgeBases.id, knowledgeBaseId), eq(knowledgeBases.userId, userId)))
    .returning({ id: knowledgeBases.id });
  return updated ?? null;
}

export async function deleteOwnedKnowledgeBase(userId: string, knowledgeBaseId: string) {
  // Ownership and deletion are atomic; PostgreSQL cascades to associated notes.
  const [deleted] = await getDb().delete(knowledgeBases)
    .where(and(eq(knowledgeBases.id, knowledgeBaseId), eq(knowledgeBases.userId, userId)))
    .returning({ id: knowledgeBases.id });
  return deleted ?? null;
}

export async function selectKnowledgeBaseDashboard(userId: string): Promise<KnowledgeBaseDashboard> {
  const bases = await getDb().select({
    id: knowledgeBases.id,
    title: knowledgeBases.title,
    description: knowledgeBases.description,
    createdAt: knowledgeBases.createdAt,
    noteCount: count(notes.id),
  }).from(knowledgeBases)
    .leftJoin(notes, eq(notes.knowledgeBaseId, knowledgeBases.id))
    .where(eq(knowledgeBases.userId, userId))
    .groupBy(knowledgeBases.id)
    .orderBy(desc(knowledgeBases.createdAt), desc(knowledgeBases.id));

  const populatedBaseCount = bases.filter(base => base.noteCount > 0).length;
  return {
    knowledgeBases: bases,
    noteCount: bases.reduce((total, base) => total + base.noteCount, 0),
    populatedBaseCount,
    emptyBaseCount: bases.length - populatedBaseCount,
  };
}
