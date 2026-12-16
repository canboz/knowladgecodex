import { z } from "zod";

export const knowledgeBaseIdSchema = z.uuid("Invalid knowledge base ID.");

export const createKnowledgeBaseSchema = z.strictObject({
  title: z.string().trim().min(1, "Enter a title.").max(255, "Use 255 characters or fewer."),
  description: z.string().trim().max(10_000, "Use 10,000 characters or fewer.").optional(),
});

export const updateKnowledgeBaseSchema = createKnowledgeBaseSchema.extend({
  knowledgeBaseId: knowledgeBaseIdSchema,
});

export const deleteKnowledgeBaseSchema = z.strictObject({
  knowledgeBaseId: knowledgeBaseIdSchema,
});

export type CreateKnowledgeBaseInput = z.input<typeof createKnowledgeBaseSchema>;
export type UpdateKnowledgeBaseInput = z.input<typeof updateKnowledgeBaseSchema>;
export type DeleteKnowledgeBaseInput = z.input<typeof deleteKnowledgeBaseSchema>;
export type KnowledgeBaseFieldErrors = Partial<Record<keyof CreateKnowledgeBaseInput, string[]>>;

export type CreateKnowledgeBaseResult =
  | { success: true; knowledgeBaseId: string }
  | { success: false; code: "UNAUTHENTICATED" | "VALIDATION_ERROR" | "CREATE_FAILED"; message: string; fieldErrors?: KnowledgeBaseFieldErrors };

export type UpdateKnowledgeBaseResult =
  | { success: true; knowledgeBaseId: string }
  | { success: false; code: "UNAUTHENTICATED" | "VALIDATION_ERROR" | "NOT_FOUND" | "UPDATE_FAILED"; message: string; fieldErrors?: Partial<Record<keyof UpdateKnowledgeBaseInput, string[]>> };

export type DeleteKnowledgeBaseResult =
  | { success: true; knowledgeBaseId: string }
  | { success: false; code: "UNAUTHENTICATED" | "VALIDATION_ERROR" | "NOT_FOUND" | "DELETE_FAILED"; message: string };
