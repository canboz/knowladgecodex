"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { createKnowledgeBaseSchema, type CreateKnowledgeBaseInput, type CreateKnowledgeBaseResult } from "@/schemas/knowledge-base";
import { createKnowledgeBaseForUser } from "@/services/knowledge-bases";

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
