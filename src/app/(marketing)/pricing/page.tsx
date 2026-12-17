import type { Metadata } from "next";
import { Suspense } from "react";
import { PricingTable } from "@clerk/nextjs";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Pricing | Knowledge Base" };

export default function PricingPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8">
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-medium tracking-tight">Plans for your growing knowledge</h1>
        <p className="mt-4 text-sm text-stone-500">Choose the plan that fits your learning.</p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <PricingTable for="user" highlightedPlan="pro" newSubscriptionRedirectUrl="/billing" />
      </Suspense>
    </main>
  );
}
