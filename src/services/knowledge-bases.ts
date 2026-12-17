import "server-only";

import { deleteOwnedKnowledgeBase, insertKnowledgeBase, selectKnowledgeBaseDashboard, selectOwnedKnowledgeBaseDetails, updateOwnedKnowledgeBase } from "@/db/queries/knowledge-bases";
import { knowledgeBaseIdSchema, type CreateKnowledgeBaseInput, type DeleteKnowledgeBaseInput, type UpdateKnowledgeBaseInput } from "@/schemas/knowledge-base";
import { getNoteAccessLimitForUser } from "@/services/billing";

export async function getKnowledgeBaseDetailsForUser(userId: string, knowledgeBaseId: string) {
  const parsed = knowledgeBaseIdSchema.safeParse(knowledgeBaseId);
  if (!parsed.success) return null;
  return selectOwnedKnowledgeBaseDetails(userId, parsed.data, await getNoteAccessLimitForUser(userId));
}

// Caller must obtain userId from the verified Clerk session, never client input.
export async function createKnowledgeBaseForUser(userId: string, input: CreateKnowledgeBaseInput) {
  return insertKnowledgeBase({ userId, title: input.title, description: input.description || null });
}

export async function updateKnowledgeBaseForUser(userId: string, input: UpdateKnowledgeBaseInput) {
  return updateOwnedKnowledgeBase(userId, input.knowledgeBaseId, {
    title: input.title,
    description: input.description || null,
  });
}

export async function getKnowledgeBaseDashboard(userId: string) {
  return selectKnowledgeBaseDashboard(userId);
}

export async function deleteKnowledgeBaseForUser(userId: string, input: DeleteKnowledgeBaseInput) {
  return deleteOwnedKnowledgeBase(userId, input.knowledgeBaseId);
}
