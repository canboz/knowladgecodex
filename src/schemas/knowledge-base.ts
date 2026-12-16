import { z } from "zod";

export const createKnowledgeBaseSchema = z.strictObject({
  title: z.string().trim().min(1, "Enter a title.").max(255, "Use 255 characters or fewer."),
  description: z.string().trim().max(10_000, "Use 10,000 characters or fewer.").optional(),
});

export type CreateKnowledgeBaseInput = z.input<typeof createKnowledgeBaseSchema>;
export type KnowledgeBaseFieldErrors = Partial<Record<keyof CreateKnowledgeBaseInput, string[]>>;

export type CreateKnowledgeBaseResult =
  | { success: true; knowledgeBaseId: string }
  | { success: false; code: "UNAUTHENTICATED" | "VALIDATION_ERROR" | "CREATE_FAILED"; message: string; fieldErrors?: KnowledgeBaseFieldErrors };
