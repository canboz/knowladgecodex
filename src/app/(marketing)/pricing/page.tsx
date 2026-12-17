import type { Metadata } from "next";
import { Suspense } from "react";
import { PricingTable } from "@clerk/nextjs";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { UpgradeButton } from "@/components/billing/upgrade-button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUserBilling, getProCheckoutPlanId } from "@/services/billing";
import { countNotesForUser } from "@/db/queries/notes";
import { BILLING_FEATURES, FREE_NOTE_LIMIT } from "@/lib/billing/config";
import { Skeleton } from "@/components/ui/skeleton";
import { isBillingEnabled } from "@/lib/billing/environment";

export const metadata: Metadata = { title: "Pricing | Knowledge Base" };

async function CurrentSubscription() {
  const billingEnabled = isBillingEnabled();
  const billing = await getCurrentUserBilling();
  if (!billing) {
    return <Card className="mb-8 flex-row flex-wrap items-center justify-between border-border p-5 ring-0"><p className="text-sm text-slate-600">Sign in to view your plan and choose a subscription.</p><Link href="/sign-in?redirect_url=%2Fpricing" className={buttonVariants({ variant: "outline" })}>Sign in</Link></Card>;
  }
  const total = await countNotesForUser(billing.userId);
  const unlimited = billing.features[BILLING_FEATURES.unlimitedNotes];
  let proPlanId: string | null = null;
  if (billingEnabled && billing.plan !== "pro") {
    try { proPlanId = await getProCheckoutPlanId(); } catch { /* Clerk's pricing table still provides catalog loading and checkout. */ }
  }
  return (
    <Card className="mb-8 flex-row flex-wrap items-center justify-between gap-5 border-border bg-card p-5 ring-0 sm:p-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3"><h2 className="font-medium">Your current plan</h2><Badge variant="outline">{billing.plan === "pro" ? "Pro" : billing.plan === "free" ? "Free" : "Plan unavailable"}</Badge></div>
        <p className="text-sm text-slate-500">{unlimited ? `${total} notes · Unlimited allowance` : `${total} of ${FREE_NOTE_LIMIT} notes used across all knowledge bases`}</p>
        {!unlimited && total >= FREE_NOTE_LIMIT && <p className="text-sm text-primary">You have reached the Free limit. Upgrade to add more notes.</p>}
      </div>
      {!billingEnabled ? <p className="text-sm text-slate-500">Subscriptions are not available yet.</p> : billing.plan === "pro" ? <Link href="/billing" className={buttonVariants({ variant: "outline" })}>Manage subscription</Link> : proPlanId ? <UpgradeButton planId={proPlanId} /> : <a href="#subscription-plans" className={buttonVariants()}>Upgrade to Pro</a>}
    </Card>
  );
}

export default function PricingPage() {
  const billingEnabled = isBillingEnabled();
  return (
    <main id="workspace-content" className="mx-auto w-full max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
      <header className="mb-12 text-center"><Badge variant="outline" className="mb-5 rounded-full bg-card px-3 py-1 text-primary">SIMPLE PLANS. MORE POSSIBILITY.</Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Plans for your growing knowledge</h1>
        <p className="mt-4 text-sm text-slate-500">Start with three notes. Upgrade for more room to learn.</p>
      </header>
      <Suspense fallback={<div role="status" aria-label="Loading your subscription"><Skeleton className="mb-8 h-32 w-full" /></div>}><CurrentSubscription /></Suspense>
      <section aria-label="Compare Free and Pro" className="mb-10 grid gap-5 md:grid-cols-2">
        <Card className="gap-5 border border-border bg-card p-6 ring-0 sm:p-8">
          <h2 className="text-2xl font-semibold">Free</h2><p className="text-4xl font-semibold tracking-tight">$0 <span className="text-sm font-normal text-muted-foreground">to get started</span></p>
          <p className="text-sm text-slate-500">A simple place to start collecting knowledge.</p>
          <ul className="space-y-4 text-sm leading-6 text-slate-600">
            <li className="flex gap-2"><Check className="size-4 shrink-0 text-primary" />Up to {FREE_NOTE_LIMIT} notes total across all knowledge bases</li>
            <li className="flex gap-2"><Check className="size-4 shrink-0 text-primary" />Create, edit, and organize notes</li>
            <li className="flex gap-2"><Check className="size-4 shrink-0 text-primary" />Practice with interactive quizzes</li>
          </ul>
        </Card>
        <Card className="gap-5 border border-primary/30 bg-secondary/50 p-6 ring-0 sm:p-8">
          <div className="flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-2xl font-semibold"><Sparkles className="size-5 text-primary" />Pro</h2><Badge>More room to grow</Badge></div><p className="text-sm leading-6 text-muted-foreground">{billingEnabled ? "Pricing and checkout available below." : "Pro subscriptions are not available yet."}</p>
          <p className="text-sm text-slate-500">More space for your ideas and discoveries.</p>
          <ul className="space-y-3 text-sm text-slate-600">
            <li className="flex gap-2"><Check className="size-4 shrink-0 text-primary" />Unlimited notes across all knowledge bases</li>
            <li className="flex gap-2"><Check className="size-4 shrink-0 text-primary" />AI-powered question and answer generation</li>
            <li className="flex gap-2"><Check className="size-4 shrink-0 text-primary" />Everything included in Free</li>
          </ul>
        </Card>
      </section>
      <section id="subscription-plans" aria-labelledby="subscription-plans-title" className="scroll-mt-28">
      <h2 id="subscription-plans-title" className="mb-5 text-xl font-medium">Choose your plan</h2>
      <Suspense fallback={<div role="status" aria-label="Loading subscription plans"><Skeleton className="h-96 w-full" /></div>}>
        {billingEnabled ? (
          <PricingTable
            for="user"
            highlightedPlan="pro"
            newSubscriptionRedirectUrl="/billing/complete"
            // Benefits are described above with readable labels. Keep the catalog
            // focused on Clerk-managed prices and checkout, not internal feature names.
            appearance={{ elements: { pricingTableCardFeaturesList: { display: "none" } } }}
          />
        ) : (
          <Card className="border-border p-6 ring-0">
            <p className="text-sm text-slate-600">Subscriptions are not available yet. You can continue using Free with up to three notes.</p>
          </Card>
        )}
      </Suspense>
      </section>
    </main>
  );
}
