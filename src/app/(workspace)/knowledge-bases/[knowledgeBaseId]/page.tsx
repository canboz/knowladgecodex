import type { Metadata } from "next";
import { AuthenticatedPagePlaceholder } from "@/components/shared/authenticated-page-placeholder";

export const metadata: Metadata = { title: "Details | Knowledge Base" };

export default function KnowledgeBaseDetailsPage() {
  return <AuthenticatedPagePlaceholder title="Knowledge base details" description="Knowledge base details are coming soon." />;
}
