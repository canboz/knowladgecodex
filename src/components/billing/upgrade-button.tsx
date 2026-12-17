"use client";

import { Show } from "@clerk/nextjs";
import { CheckoutButton } from "@clerk/nextjs/experimental";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function UpgradeButton({ planId }: { planId: string }) {
  return (
    <Show when="signed-in">
      <CheckoutButton for="user" planId={planId} planPeriod="month" newSubscriptionRedirectUrl="/billing/complete">
        <Button className="h-10"><Sparkles className="size-4" />Upgrade to Pro</Button>
      </CheckoutButton>
    </Show>
  );
}
