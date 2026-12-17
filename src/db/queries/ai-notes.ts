import "server-only";

import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { aiNoteGeneration, knowledgeBases } from "@/db/schema";
import type { GeneratedNote } from "@/schemas/ai-notes";

export async function selectOwnedAiTopic(userId: string, knowledgeBaseId: string) {
  const [topic] = await getDb().select({ title: knowledgeBases.title, description: knowledgeBases.description })
    .from(knowledgeBases).where(and(eq(knowledgeBases.id, knowledgeBaseId), eq(knowledgeBases.userId, userId)));
  return topic ?? null;
}

export async function reserveAiGeneration(userId: string, token: string) {
  const rows = await getDb().insert(aiNoteGeneration).values({
    userId, token, nextAllowedAt: sql`now() + interval '2 minutes'`,
  }).onConflictDoUpdate({
    target: aiNoteGeneration.userId,
    set: { token, nextAllowedAt: sql`now() + interval '2 minutes'` },
    setWhere: sql`${aiNoteGeneration.nextAllowedAt} <= now()`,
  }).returning({ token: aiNoteGeneration.token });
  return rows.length === 1;
}

export async function insertGeneratedNotes(userId: string, knowledgeBaseId: string, token: string, notes: GeneratedNote[]) {
  // One PostgreSQL statement: either every note is inserted or the entire insert rolls back.
  // Recheck ownership and the reservation after the external AI call.
  const result = await getDb().execute(sql`
    with reservation as (
      update ai_note_generation
      set token = gen_random_uuid()
      where user_id = ${userId} and token = ${token}::uuid
        and next_allowed_at > now()
        and exists (select 1 from knowledge_bases where id = ${knowledgeBaseId}::uuid and user_id = ${userId})
      returning user_id
    )
    insert into notes (knowledge_base_id, question, answer)
    select kb.id, item.question, item.answer
    from knowledge_bases kb
    cross join jsonb_to_recordset(${JSON.stringify(notes)}::jsonb) as item(question text, answer text)
    where kb.id = ${knowledgeBaseId}::uuid and kb.user_id = ${userId}
      and exists (select 1 from reservation)
    returning id
  `);
  return result.rows.length;
}
