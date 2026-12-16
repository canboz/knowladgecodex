import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

export const metadata: Metadata = { title: "Dashboard | Knowledge Base" };

export default async function DashboardPage() {
  await auth.protect({ unauthenticatedUrl: "/sign-in" });

  return <DashboardOverview />;
}
