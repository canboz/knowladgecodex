import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import type { NoteUsage } from "@/types/billing";

export function SubscriptionUsage({ usage }: { usage: NoteUsage }) {
  const limited = usage.noteLimit !== null;
  return (
    <Card className="mb-8 gap-4 border border-border bg-card p-5 ring-0 sm:p-6" aria-label="Subscription and account note usage">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3"><h2 className="text-sm font-medium">Your plan</h2><Badge variant="outline">{usage.plan === "pro" ? "Pro" : usage.plan === "free" ? "Free" : "Plan unavailable"}</Badge></div>
          <p className="text-sm text-slate-600">{limited ? `${usage.noteCount}/${usage.noteLimit} notes` : `${usage.noteCount} notes · Unlimited`}</p>
          <p className="text-xs text-slate-500">Across all your knowledge bases, including preserved restricted notes.</p>
        </div>
        {limited && <Link href="/pricing" className={buttonVariants({ variant: "outline" })}>Upgrade to Pro</Link>}
      </div>
      {usage.noteLimit !== null && <div role="progressbar" aria-label="Account note usage" aria-valuemin={0} aria-valuemax={usage.noteLimit} aria-valuenow={Math.min(usage.noteCount, usage.noteLimit)} aria-valuetext={`${usage.noteCount} of ${usage.noteLimit} notes stored`} className="h-2 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${Math.min(100, (usage.noteCount / usage.noteLimit) * 100)}%` }} />
      </div>}
      {limited && <p className="text-sm leading-6 text-slate-500">{usage.canCreateNote ? "Free includes three notes in total. Upgrade for unlimited notes and access to Pro features." : "Your Free note limit is reached. Delete notes to free space, or upgrade to Pro to add more and access all preserved notes."}</p>}
    </Card>
  );
}
