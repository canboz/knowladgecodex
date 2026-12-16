import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { PagePlaceholder } from "@/components/shared/page-placeholder";

export const metadata: Metadata = { title: "Dashboard | Knowledge Base" };

export default async function DashboardPage() {
  await auth.protect({ unauthenticatedUrl: "/sign-in" });

  return <PagePlaceholder title="Dashboard" description="Your workspace is coming soon." />;
}
