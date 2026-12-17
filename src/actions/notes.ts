"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { createNoteSchema, type CreateNoteInput, type CreateNoteResult } from "@/schemas/note";
import { createNoteForUser } from "@/services/notes";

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
