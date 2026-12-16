import type { KnowledgeBase } from "@/db/schema";

export type KnowledgeBaseSummary = Pick<KnowledgeBase, "id" | "title" | "description" | "createdAt"> & {
  noteCount: number;
};

export type KnowledgeBaseDashboard = {
  knowledgeBases: KnowledgeBaseSummary[];
  noteCount: number;
  populatedBaseCount: number;
  emptyBaseCount: number;
};
