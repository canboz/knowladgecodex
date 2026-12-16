import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { getKnowledgeBaseDashboard } from "@/services/knowledge-bases";

export const metadata: Metadata = { title: "Dashboard | Knowledge Base" };

async function DashboardContent() {
  const { userId } = await auth.protect({ unauthenticatedUrl: "/sign-in" });
  const dashboard = await getKnowledgeBaseDashboard(userId);

  return <DashboardOverview {...dashboard} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
