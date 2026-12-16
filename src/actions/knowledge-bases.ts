"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { createKnowledgeBaseSchema, updateKnowledgeBaseSchema, type CreateKnowledgeBaseInput, type CreateKnowledgeBaseResult, type UpdateKnowledgeBaseInput, type UpdateKnowledgeBaseResult } from "@/schemas/knowledge-base";
import { createKnowledgeBaseForUser, updateKnowledgeBaseForUser } from "@/services/knowledge-bases";

export async function createKnowledgeBase(input: CreateKnowledgeBaseInput): Promise<CreateKnowledgeBaseResult> {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) {
    return { success: false, code: "UNAUTHENTICATED", message: "Your session has expired. Please sign in again." };
  }

  const parsed = createKnowledgeBaseSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, code: "VALIDATION_ERROR", message: "Please check the knowledge base details.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  // Creation is available to every authenticated user in the current free offering.
  // No paid Clerk features or subscription limits have been configured yet.
  let created: { id: string };
  try {
    created = await createKnowledgeBaseForUser(userId, parsed.data);
  } catch {
    // Never send database errors, connection strings, or credentials to clients.
    return { success: false, code: "CREATE_FAILED", message: "We couldn’t create your knowledge base. Please try again." };
  }

  revalidatePath("/dashboard");
  return { success: true, knowledgeBaseId: created.id };
}

export async function updateKnowledgeBase(input: UpdateKnowledgeBaseInput): Promise<UpdateKnowledgeBaseResult> {
  const { isAuthenticated, userId } = await auth();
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
  revalidatePath(`/knowledge-bases/${updated.id}`);
  return { success: true, knowledgeBaseId: updated.id };
}
