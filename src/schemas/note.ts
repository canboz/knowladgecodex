import { z } from "zod";
import { knowledgeBaseIdSchema } from "./knowledge-base";

export const createNoteSchema = z.strictObject({
  knowledgeBaseId: knowledgeBaseIdSchema,
  question: z.string().trim().min(1, "Enter a question.").max(10_000, "Use 10,000 characters or fewer."),
  answer: z.string().trim().min(1, "Enter an answer.").max(50_000, "Use 50,000 characters or fewer."),
});

export type CreateNoteInput = z.input<typeof createNoteSchema>;
export type NoteFieldErrors = Partial<Record<keyof CreateNoteInput, string[]>>;
export type CreateNoteResult =
  | { success: true; noteId: string }
  | { success: false; code: "UNAUTHENTICATED" | "VALIDATION_ERROR" | "NOT_FOUND" | "CREATE_FAILED"; message: string; fieldErrors?: NoteFieldErrors };
