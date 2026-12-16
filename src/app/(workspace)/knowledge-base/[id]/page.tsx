import type { Metadata } from "next";
import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { KnowledgeBaseDetails } from "@/components/knowledge-base/knowledge-base-details";
import { KnowledgeBaseDetailsSkeleton } from "@/components/knowledge-base/details-skeleton";
import { getKnowledgeBaseDetailsForUser } from "@/services/knowledge-bases";

export const metadata: Metadata = { title: "Knowledge Base Details | Knowledge Base" };

type Props = { params: Promise<{ id: string }> };

async function DetailsContent({ params }: Props) {
  const { userId } = await auth.protect({ unauthenticatedUrl: "/sign-in" });
  const { id } = await params;
  const knowledgeBase = await getKnowledgeBaseDetailsForUser(userId, id);
  if (!knowledgeBase) notFound();
  return <KnowledgeBaseDetails knowledgeBase={knowledgeBase} />;
}

export default function KnowledgeBaseDetailsPage({ params }: Props) {
  return <Suspense fallback={<KnowledgeBaseDetailsSkeleton />}><DetailsContent params={params} /></Suspense>;
}
