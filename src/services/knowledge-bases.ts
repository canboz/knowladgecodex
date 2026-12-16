import "server-only";

import { insertKnowledgeBase, selectKnowledgeBaseDashboard } from "@/db/queries/knowledge-bases";
import type { CreateKnowledgeBaseInput } from "@/schemas/knowledge-base";

// Caller must obtain userId from the verified Clerk session, never client input.
export async function createKnowledgeBaseForUser(userId: string, input: CreateKnowledgeBaseInput) {
  return insertKnowledgeBase({ userId, title: input.title, description: input.description || null });
}

export async function getKnowledgeBaseDashboard(userId: string) {
  return selectKnowledgeBaseDashboard(userId);
}
