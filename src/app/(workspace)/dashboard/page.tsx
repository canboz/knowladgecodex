import type { Metadata } from "next";
import { AuthenticatedPagePlaceholder } from "@/components/shared/authenticated-page-placeholder";

export const metadata: Metadata = { title: "Dashboard | Knowledge Base" };

export default function DashboardPage() {
  return <AuthenticatedPagePlaceholder title="Dashboard" description="Your workspace is coming soon." />;
}
