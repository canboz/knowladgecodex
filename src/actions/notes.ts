"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { createNoteSchema, deleteNoteSchema, updateNoteSchema, type CreateNoteInput, type CreateNoteResult, type DeleteNoteInput, type DeleteNoteResult, type UpdateNoteInput, type UpdateNoteResult } from "@/schemas/note";
import { createNoteForUser, deleteNoteForUser, updateNoteForUser } from "@/services/notes";

export async function deleteNote(input: DeleteNoteInput): Promise<DeleteNoteResult> {
  let session: Awaited<ReturnType<typeof auth>>;
  try {
    session = await auth();
  } catch {
    return { success: false, code: "DELETE_FAILED", message: "We couldn't verify your session. Please try again." };
  }
  const { isAuthenticated, userId } = session;
  if (!isAuthenticated || !userId) {
    return { success: false, code: "UNAUTHENTICATED", message: "Your session has expired. Please sign in again." };
  }
  const parsed = deleteNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, code: "VALIDATION_ERROR", message: "Invalid note. Refresh the page and try again." };
  }
  // All authenticated owners may delete notes, including after a downgrade.
  let deleted: { id: string; knowledgeBaseId: string } | null;
  try {
    deleted = await deleteNoteForUser(userId, parsed.data);
  } catch {
    return { success: false, code: "DELETE_FAILED", message: "We couldn't delete your note. Please try again." };
  }
  if (!deleted) {
    return { success: false, code: "NOT_FOUND", message: "This note is no longer available or you don't have permission to delete it." };
  }
  revalidatePath(`/knowledge-base/${deleted.knowledgeBaseId}`);
  // Deleting an accessible note may unlock an older restricted note in any base.
  revalidatePath("/knowledge-base/[id]", "page");
  revalidatePath("/knowledge-base/[id]/quiz", "page");
  revalidatePath("/dashboard");
  revalidatePath("/quiz");
  revalidatePath("/pricing");
  revalidatePath("/billing");
  return { success: true, noteId: deleted.id };
}

export async function updateNote(input: UpdateNoteInput): Promise<UpdateNoteResult> {
  let session: Awaited<ReturnType<typeof auth>>;
  try {
    session = await auth();
  } catch {
    return { success: false, code: "UPDATE_FAILED", message: "We couldn't verify your session. Please try again." };
  }
  const { isAuthenticated, userId } = session;
  if (!isAuthenticated || !userId) {
    return { success: false, code: "UNAUTHENTICATED", message: "Your session has expired. Please sign in again." };
  }
  const parsed = updateNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, code: "VALIDATION_ERROR", message: "Please check the note details.", fieldErrors: parsed.error.flatten().fieldErrors };
  }
  // Editing existing notes does not consume additional quota.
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
  revalidatePath(`/knowledge-base/${updated.knowledgeBaseId}/quiz`);
  return { success: true, noteId: updated.id };
}

export async function createNote(input: CreateNoteInput): Promise<CreateNoteResult> {
  let session: Awaited<ReturnType<typeof auth>>;
  try {
    session = await auth();
  } catch {
    return { success: false, code: "CREATE_FAILED", message: "We couldn't verify your session. Please try again." };
  }
  const { isAuthenticated, userId } = session;
  if (!isAuthenticated || !userId) {
    return { success: false, code: "UNAUTHENTICATED", message: "Your session has expired. Please sign in again." };
  }

  const parsed = createNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, code: "VALIDATION_ERROR", message: "Please check the note details.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  let created: { id: string } | "LIMIT_REACHED" | null;
  try {
    created = await createNoteForUser(userId, parsed.data);
  } catch {
    return { success: false, code: "CREATE_FAILED", message: "We couldn't create your note. Please try again." };
  }
  if (created === "LIMIT_REACHED") {
    return { success: false, code: "NOTE_LIMIT_REACHED", message: "Free includes 3 notes in total across all knowledge bases. Upgrade to Pro for unlimited notes." };
  }
  if (!created) {
    return { success: false, code: "NOT_FOUND", message: "This knowledge base is no longer available or you don't have permission to add notes." };
  }

  revalidatePath(`/knowledge-base/${parsed.data.knowledgeBaseId}`);
  revalidatePath(`/knowledge-base/${parsed.data.knowledgeBaseId}/quiz`);
  revalidatePath("/dashboard");
  revalidatePath("/quiz");
  revalidatePath("/pricing");
  revalidatePath("/billing");
  return { success: true, noteId: created.id };
}
