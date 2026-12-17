import type { KnowledgeBase, Note } from "@/db/schema";

export type KnowledgeBaseDetails = Pick<KnowledgeBase, "id" | "title" | "description" | "createdAt" | "updatedAt"> & {
  notes: Note[];
  restrictedNotes: Pick<Note, "id" | "createdAt">[];
};

export type KnowledgeBaseSummary = Pick<KnowledgeBase, "id" | "title" | "description" | "createdAt"> & {
  noteCount: number;
};

export type KnowledgeBaseDashboard = {
  knowledgeBases: KnowledgeBaseSummary[];
  noteCount: number;
  populatedBaseCount: number;
  emptyBaseCount: number;
};
