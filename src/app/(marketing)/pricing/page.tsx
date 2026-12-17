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
    return <Card className="mb-8 flex-row flex-wrap items-center justify-between border-[#e5e2d8] p-5 ring-0"><p className="text-sm text-stone-600">Sign in to view your plan and choose a subscription.</p><Link href="/sign-in?redirect_url=%2Fpricing" className={buttonVariants({ variant: "outline" })}>Sign in</Link></Card>;
  }
  const total = await countNotesForUser(billing.userId);
  const unlimited = billing.features[BILLING_FEATURES.unlimitedNotes];
  let proPlanId: string | null = null;
  if (billingEnabled && billing.plan !== "pro") {
    try { proPlanId = await getProCheckoutPlanId(); } catch { /* Clerk's pricing table still provides catalog loading and checkout. */ }
  }
  return (
    <Card className="mb-8 flex-row flex-wrap items-center justify-between gap-5 border-[#e5e2d8] bg-[#fffefb] p-5 ring-0 sm:p-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3"><h2 className="font-medium">Your current plan</h2><Badge variant="outline">{billing.plan === "pro" ? "Pro" : billing.plan === "free" ? "Free" : "Plan unavailable"}</Badge></div>
        <p className="text-sm text-stone-500">{unlimited ? `${total} notes · Unlimited allowance` : `${total} of ${FREE_NOTE_LIMIT} notes used across all knowledge bases`}</p>
        {!unlimited && total >= FREE_NOTE_LIMIT && <p className="text-sm text-[#9c482c]">You have reached the Free limit. Upgrade to add more notes.</p>}
      </div>
      {!billingEnabled ? <p className="text-sm text-stone-500">Subscriptions are not available yet.</p> : billing.plan === "pro" ? <Link href="/billing" className={buttonVariants({ variant: "outline" })}>Manage subscription</Link> : proPlanId ? <UpgradeButton planId={proPlanId} /> : <a href="#subscription-plans" className={buttonVariants()}>Upgrade to Pro</a>}
    </Card>
  );
}

export default function PricingPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8">
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-medium tracking-tight">Plans for your growing knowledge</h1>
        <p className="mt-4 text-sm text-stone-500">Start with three notes. Upgrade for more room to learn.</p>
      </header>
      <Suspense fallback={<Skeleton className="mb-8 h-32 w-full" />}><CurrentSubscription /></Suspense>
      <section aria-label="Compare Free and Pro" className="mb-10 grid gap-5 md:grid-cols-2">
        <Card className="gap-4 border-[#e5e2d8] bg-[#fffefb] p-6 ring-0 sm:p-8">
          <h2 className="text-2xl font-medium">Free</h2>
          <p className="text-sm text-stone-500">A simple place to start collecting knowledge.</p>
          <ul className="space-y-3 text-sm text-stone-600">
            <li className="flex gap-2"><Check className="size-4 shrink-0 text-[#7d8966]" />Up to {FREE_NOTE_LIMIT} notes total across all knowledge bases</li>
            <li className="flex gap-2"><Check className="size-4 shrink-0 text-[#7d8966]" />Create, edit, and organize notes</li>
            <li className="flex gap-2"><Check className="size-4 shrink-0 text-[#7d8966]" />Practice with interactive quizzes</li>
          </ul>
        </Card>
        <Card className="gap-4 border-[#c8d0b6] bg-[#f1f3e9] p-6 ring-0 sm:p-8">
          <h2 className="flex items-center gap-2 text-2xl font-medium"><Sparkles className="size-5 text-[#7d8966]" />Pro</h2>
          <p className="text-sm text-stone-500">More space for your ideas and discoveries.</p>
          <ul className="space-y-3 text-sm text-stone-600">
            <li className="flex gap-2"><Check className="size-4 shrink-0 text-[#7d8966]" />Unlimited notes across all knowledge bases</li>
            <li className="flex gap-2"><Check className="size-4 shrink-0 text-[#7d8966]" />AI-powered note generation (coming soon)</li>
            <li className="flex gap-2"><Check className="size-4 shrink-0 text-[#7d8966]" />Everything included in Free</li>
          </ul>
        </Card>
      </section>
      <section id="subscription-plans" aria-labelledby="subscription-plans-title" className="scroll-mt-8">
      <h2 id="subscription-plans-title" className="mb-5 text-xl font-medium">Choose your plan</h2>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        {isBillingEnabled() ? (
          <PricingTable for="user" highlightedPlan="pro" newSubscriptionRedirectUrl="/pricing" />
        ) : (
          <Card className="border-[#e5e2d8] p-6 ring-0">
            <p className="text-sm text-stone-600">Subscriptions are not available yet. You can continue using Free with up to three notes.</p>
            {process.env.NODE_ENV === "development" && (
              <p className="text-sm leading-6 text-stone-500">Enable User Billing in the <a href="https://dashboard.clerk.com/~/billing/settings" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Clerk Dashboard</a> using the development gateway, publish Free and Pro, then set <code>CLERK_BILLING_ENABLED=true</code> in <code>.env.local</code> and restart the development server.</p>
            )}
          </Card>
        )}
      </Suspense>
      </section>
    </main>
  );
}
