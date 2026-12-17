import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { getCurrentUserBilling } from "@/services/billing";
import { BILLING_FEATURES } from "@/lib/billing/config";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageSkeleton } from "@/components/shared/page-skeleton";

export const metadata: Metadata = { title: "Billing | Knowledge Base" };

async function BillingContent() {
  await auth.protect({ unauthenticatedUrl: "/sign-in" });
  const billing = await getCurrentUserBilling();
  const planLabel = billing?.plan === "pro" ? "Pro" : billing?.plan === "free" ? "Free" : "Not available";

  return (
    <main id="workspace-content" className="mx-auto max-w-3xl px-5 py-8 sm:px-8 sm:py-10">
      <h1 className="mb-6 text-3xl font-medium tracking-tight">Your subscription</h1>
      <Card className="border border-border bg-card p-6 ring-0">
        <h2 className="text-xl font-medium">Current plan: {planLabel}</h2>
        <dl className="space-y-4 text-sm">
          <div className="flex flex-wrap justify-between gap-2"><dt>Unlimited notes</dt><dd>{billing?.features[BILLING_FEATURES.unlimitedNotes] ? "Included" : "Not included"}</dd></div>
          <div className="flex flex-wrap justify-between gap-2"><dt>AI note generation</dt><dd>{billing?.features[BILLING_FEATURES.aiNoteGeneration] ? "Included" : "Not included"}</dd></div>
        </dl>
        <p className="text-sm leading-6 text-slate-500">Manage your subscription and payment details through Manage account in your account menu.</p>
        <Link href="/pricing" className={buttonVariants({ variant: "outline", className: "self-start" })}>View plans</Link>
      </Card>
    </main>
  );
}

export default function BillingPage() {
  return <Suspense fallback={<PageSkeleton compact label="Loading your subscription" />}><BillingContent /></Suspense>;
}
