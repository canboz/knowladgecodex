import { z } from "zod";
import { knowledgeBaseIdSchema } from "./knowledge-base";

export const createNoteSchema = z.strictObject({
  knowledgeBaseId: knowledgeBaseIdSchema,
  question: z.string().trim().min(1, "Enter a question.").max(10_000, "Use 10,000 characters or fewer."),
  answer: z.string().trim().min(1, "Enter an answer.").max(50_000, "Use 50,000 characters or fewer."),
});

export type CreateNoteInput = z.input<typeof createNoteSchema>;
export const deleteNoteSchema = z.strictObject({ noteId: z.uuid("Invalid note ID.") });
export type DeleteNoteInput = z.input<typeof deleteNoteSchema>;
export type DeleteNoteResult =
  | { success: true; noteId: string }
  | { success: false; code: "UNAUTHENTICATED" | "VALIDATION_ERROR" | "NOT_FOUND" | "DELETE_FAILED"; message: string };
export const updateNoteSchema = createNoteSchema.omit({ knowledgeBaseId: true }).extend({
  noteId: z.uuid("Invalid note ID."),
});
export type UpdateNoteInput = z.input<typeof updateNoteSchema>;
export type UpdateNoteResult =
  | { success: true; noteId: string }
  | { success: false; code: "UNAUTHENTICATED" | "VALIDATION_ERROR" | "NOT_FOUND" | "UPDATE_FAILED"; message: string; fieldErrors?: Partial<Record<keyof UpdateNoteInput, string[]>> };
export type NoteFieldErrors = Partial<Record<keyof CreateNoteInput, string[]>>;
export type CreateNoteResult =
  | { success: true; noteId: string }
  | { success: false; code: "UNAUTHENTICATED" | "VALIDATION_ERROR" | "NOT_FOUND" | "CREATE_FAILED" | "NOTE_LIMIT_REACHED"; message: string; fieldErrors?: NoteFieldErrors };
