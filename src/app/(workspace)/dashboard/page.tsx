import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/shared/page-placeholder";

export const metadata: Metadata = { title: "Dashboard | Knowledge Base" };

export default function DashboardPage() {
  return <PagePlaceholder title="Dashboard" description="Your workspace is coming soon." />;
}
