import { z } from "zod";

export const AI_NOTE_COUNT = 20;

export const generateNotesActionSchema = z.strictObject({ knowledgeBaseId: z.uuid() });
export type GenerateNotesActionInput = z.input<typeof generateNotesActionSchema>;
export type GenerateNotesActionResult =
  | { success: true; count: number }
  | { success: false; message: string };

export const generateAiNotesInputSchema = z.strictObject({
  title: z.string().trim().min(1).max(255),
  description: z.string().trim().max(10_000).nullish(),
});

export const generatedNoteSchema = z.strictObject({
  question: z.string().trim().min(1).max(10_000),
  answer: z.string().trim().min(1).max(50_000),
});

// Used both as the API's strict structured-output format and for local validation.
export const generatedNotesSchema = z.strictObject({
  notes: z.array(generatedNoteSchema).length(AI_NOTE_COUNT),
});

export type GenerateAiNotesInput = z.input<typeof generateAiNotesInputSchema>;
export type GeneratedNote = z.output<typeof generatedNoteSchema>;
export type AiNotesErrorCode =
  | "INVALID_INPUT" | "NOT_CONFIGURED" | "RATE_LIMITED" | "TIMEOUT"
  | "UNAVAILABLE" | "INVALID_RESPONSE" | "REFUSED" | "GENERATION_FAILED";

export type GenerateAiNotesResult =
  | { success: true; notes: GeneratedNote[] }
  | { success: false; code: AiNotesErrorCode; message: string; retryable: boolean; retryAfterSeconds?: number };
