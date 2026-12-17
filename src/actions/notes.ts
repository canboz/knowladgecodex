"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { createNoteSchema, updateNoteSchema, type CreateNoteInput, type CreateNoteResult, type UpdateNoteInput, type UpdateNoteResult } from "@/schemas/note";
import { createNoteForUser, updateNoteForUser } from "@/services/notes";

export async function updateNote(input: UpdateNoteInput): Promise<UpdateNoteResult> {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) {
    return { success: false, code: "UNAUTHENTICATED", message: "Your session has expired. Please sign in again." };
  }
  const parsed = updateNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, code: "VALIDATION_ERROR", message: "Please check the note details.", fieldErrors: parsed.error.flatten().fieldErrors };
  }
  // Subscription enforcement remains deferred to billing.
  let updated: { id: string; knowledgeBaseId: string } | null;
  try {
    updated = await updateNoteForUser(userId, parsed.data);
  } catch {
    return { success: false, code: "UPDATE_FAILED", message: "We couldn't save your note. Please try again." };
  }
  if (!updated) {
    return { success: false, code: "NOT_FOUND", message: "This note is no longer available or you don't have permission to edit it." };
  }
  revalidatePath(`/knowledge-base/${updated.knowledgeBaseId}`);
  return { success: true, noteId: updated.id };
}

export async function createNote(input: CreateNoteInput): Promise<CreateNoteResult> {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) {
    return { success: false, code: "UNAUTHENTICATED", message: "Your session has expired. Please sign in again." };
  }

  const parsed = createNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, code: "VALIDATION_ERROR", message: "Please check the note details.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  // Subscription enforcement is deferred until the billing section is implemented.
  let created: { id: string } | null;
  try {
    created = await createNoteForUser(userId, parsed.data);
  } catch {
    return { success: false, code: "CREATE_FAILED", message: "We couldn't create your note. Please try again." };
  }
  if (!created) {
    return { success: false, code: "NOT_FOUND", message: "This knowledge base is no longer available or you don't have permission to add notes." };
  }

  revalidatePath(`/knowledge-base/${parsed.data.knowledgeBaseId}`);
  revalidatePath("/dashboard");
  return { success: true, noteId: created.id };
}
