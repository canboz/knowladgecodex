"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { createKnowledgeBaseSchema, deleteKnowledgeBaseSchema, updateKnowledgeBaseSchema, type CreateKnowledgeBaseInput, type CreateKnowledgeBaseResult, type DeleteKnowledgeBaseInput, type DeleteKnowledgeBaseResult, type UpdateKnowledgeBaseInput, type UpdateKnowledgeBaseResult } from "@/schemas/knowledge-base";
import { createKnowledgeBaseForUser, deleteKnowledgeBaseForUser, updateKnowledgeBaseForUser } from "@/services/knowledge-bases";

export async function createKnowledgeBase(input: CreateKnowledgeBaseInput): Promise<CreateKnowledgeBaseResult> {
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

  const parsed = createKnowledgeBaseSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, code: "VALIDATION_ERROR", message: "Please check the knowledge base details.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  // Knowledge base creation is included in both plans; the Free quota applies to notes.
  let created: { id: string };
  try {
    created = await createKnowledgeBaseForUser(userId, parsed.data);
  } catch {
    // Never send database errors, connection strings, or credentials to clients.
    return { success: false, code: "CREATE_FAILED", message: "We couldn’t create your knowledge base. Please try again." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/quiz");
  return { success: true, knowledgeBaseId: created.id };
}

export async function updateKnowledgeBase(input: UpdateKnowledgeBaseInput): Promise<UpdateKnowledgeBaseResult> {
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

  const parsed = updateKnowledgeBaseSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, code: "VALIDATION_ERROR", message: "Please check the knowledge base details.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  // The current free offering allows owners to edit their knowledge bases.
  // The ownership check is part of the UPDATE predicate, not a prior client check.
  let updated: { id: string } | null;
  try {
    updated = await updateKnowledgeBaseForUser(userId, parsed.data);
  } catch {
    return { success: false, code: "UPDATE_FAILED", message: "We couldn’t save your changes. Please try again." };
  }

  if (!updated) {
    return { success: false, code: "NOT_FOUND", message: "This knowledge base is no longer available or you don’t have permission to edit it." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/quiz");
  revalidatePath(`/knowledge-base/${updated.id}`);
  revalidatePath(`/knowledge-base/${updated.id}/quiz`);
  return { success: true, knowledgeBaseId: updated.id };
}

export async function deleteKnowledgeBase(input: DeleteKnowledgeBaseInput): Promise<DeleteKnowledgeBaseResult> {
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

  const parsed = deleteKnowledgeBaseSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, code: "VALIDATION_ERROR", message: "Invalid knowledge base. Refresh the dashboard and try again." };
  }

  // Owners may delete their own resources on every current plan.
  let deleted: { id: string } | null;
  try {
    deleted = await deleteKnowledgeBaseForUser(userId, parsed.data);
  } catch {
    return { success: false, code: "DELETE_FAILED", message: "We couldn’t delete your knowledge base. Please try again." };
  }

  if (!deleted) {
    return { success: false, code: "NOT_FOUND", message: "This knowledge base is no longer available or you don’t have permission to delete it." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/quiz");
  revalidatePath(`/knowledge-base/${deleted.id}`);
  revalidatePath("/billing");
  revalidatePath("/pricing");
  revalidatePath("/knowledge-base/[id]", "page");
  revalidatePath("/knowledge-base/[id]/quiz", "page");
  return { success: true, knowledgeBaseId: deleted.id };
}
