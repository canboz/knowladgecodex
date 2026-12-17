import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { getKnowledgeBaseDashboard } from "@/services/knowledge-bases";
import { getNoteUsageForUser } from "@/services/billing";

export const metadata: Metadata = { title: "Dashboard | Knowledge Base" };

async function DashboardContent() {
  const { userId } = await auth.protect({ unauthenticatedUrl: "/sign-in" });
  const [dashboard, usage] = await Promise.all([getKnowledgeBaseDashboard(userId), getNoteUsageForUser(userId)]);

  return <DashboardOverview {...dashboard} usage={usage} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
