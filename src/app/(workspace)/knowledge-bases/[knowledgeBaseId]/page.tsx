import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { knowledgeBaseIdSchema } from "@/schemas/knowledge-base";
import { KnowledgeBaseDetailsSkeleton } from "@/components/knowledge-base/details-skeleton";

export const metadata: Metadata = { title: "Details | Knowledge Base" };

type Props = { params: Promise<{ knowledgeBaseId: string }> };

async function LegacyDetailsRedirect({ params }: Props) {
  await auth.protect({ unauthenticatedUrl: "/sign-in" });
  const { knowledgeBaseId } = await params;
  const parsed = knowledgeBaseIdSchema.safeParse(knowledgeBaseId);
  if (!parsed.success) notFound();
  return redirect(`/knowledge-base/${parsed.data}`);
}

export default function LegacyKnowledgeBasePage({ params }: Props) {
  return <Suspense fallback={<KnowledgeBaseDetailsSkeleton />}><LegacyDetailsRedirect params={params} /></Suspense>;
}
