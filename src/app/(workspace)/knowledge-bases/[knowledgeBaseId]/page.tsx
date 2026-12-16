import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { PagePlaceholder } from "@/components/shared/page-placeholder";

export const metadata: Metadata = { title: "Details | Knowledge Base" };

export default async function KnowledgeBaseDetailsPage() {
  await auth.protect({ unauthenticatedUrl: "/sign-in" });

  return <PagePlaceholder title="Knowledge base details" description="Knowledge base details are coming soon." />;
}
