"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getCurrentUserBilling } from "@/services/billing";
import { BILLING_FEATURES } from "@/lib/billing/config";
import { generateEducationalNotes } from "@/services/ai-notes";
import { insertGeneratedNotes, reserveAiGeneration, selectOwnedAiTopic } from "@/db/queries/ai-notes";
import { AI_NOTE_COUNT, generatedNotesSchema, generateNotesActionSchema, type GenerateNotesActionInput, type GenerateNotesActionResult } from "@/schemas/ai-notes";

export async function generateNotesWithAi(input: GenerateNotesActionInput): Promise<GenerateNotesActionResult> {
  let knowledgeBaseId: string;
  try {
    const billing = await getCurrentUserBilling();
    if (!billing) return { success: false, message: "Your session has expired. Please sign in again." };
    if (billing.plan !== "pro" || !billing.features[BILLING_FEATURES.aiNoteGeneration]) {
      return { success: false, message: "Upgrade to Pro to generate notes with AI." };
    }
    const parsed = generateNotesActionSchema.safeParse(input);
    if (!parsed.success) return { success: false, message: "Invalid knowledge base. Refresh the page and try again." };
    knowledgeBaseId = parsed.data.knowledgeBaseId;
    const topic = await selectOwnedAiTopic(billing.userId, knowledgeBaseId);
    if (!topic) return { success: false, message: "This knowledge base is unavailable or you don't have permission to access it." };
    const token = randomUUID();
    if (!await reserveAiGeneration(billing.userId, token)) {
      return { success: false, message: "Please wait two minutes between AI generation attempts, including failed attempts." };
    }
    const generated = await generateEducationalNotes(topic);
    if (!generated.success) return { success: false, message: generated.message };
    const validated = generatedNotesSchema.safeParse({ notes: generated.notes });
    if (!validated.success || new Set(validated.data.notes.map(note => note.question.toLowerCase().replace(/\s+/g, " "))).size !== AI_NOTE_COUNT) {
      return { success: false, message: "We couldn't generate 20 valid, distinct notes. Please try again later." };
    }
    // Fail closed if the session or entitlement changes during generation.
    const current = await getCurrentUserBilling();
    if (!current || current.userId !== billing.userId || current.plan !== "pro" || !current.features[BILLING_FEATURES.aiNoteGeneration]) {
      return { success: false, message: "An active Pro subscription is required to save generated notes." };
    }
    const count = await insertGeneratedNotes(billing.userId, knowledgeBaseId, token, validated.data.notes);
    if (count !== AI_NOTE_COUNT) return { success: false, message: "The knowledge base changed or this request expired. Refresh and try again." };
  } catch {
    return { success: false, message: "We couldn't generate and save your notes. Please try again later." };
  }
  revalidatePath(`/knowledge-base/${knowledgeBaseId}`);
  revalidatePath(`/knowledge-base/${knowledgeBaseId}/quiz`);
  revalidatePath("/dashboard");
  revalidatePath("/quiz");
  revalidatePath("/billing");
  revalidatePath("/pricing");
  return { success: true, count: AI_NOTE_COUNT };
}
