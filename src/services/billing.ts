import "server-only";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { BILLING_FEATURES, BILLING_PLANS, type BillingFeature, type SubscriptionPlan } from "@/lib/billing/config";

export type UserBilling = {
  userId: string;
  plan: SubscriptionPlan;
  features: Record<BillingFeature, boolean>;
};

// Read verified session claims on every request. Do not cache across users or use metadata.
export async function getCurrentUserBilling(): Promise<UserBilling | null> {
  const { isAuthenticated, userId, has } = await auth();
  if (!isAuthenticated || !userId) return null;

  // Explicit user: prefixes prevent an active organization's plan from granting personal access.
  const plan = has({ plan: `user:${BILLING_PLANS.pro}` }) ? "pro"
    : has({ plan: `user:${BILLING_PLANS.free}` }) ? "free" : "unknown";
  return {
    userId,
    plan,
    features: {
      [BILLING_FEATURES.unlimitedNotes]: has({ feature: `user:${BILLING_FEATURES.unlimitedNotes}` }),
      [BILLING_FEATURES.aiNoteGeneration]: has({ feature: `user:${BILLING_FEATURES.aiNoteGeneration}` }),
    },
  };
}

export async function getCurrentUserPlan(): Promise<SubscriptionPlan | null> {
  return (await getCurrentUserBilling())?.plan ?? null;
}

export async function hasBillingFeature(feature: BillingFeature): Promise<boolean> {
  return (await getCurrentUserBilling())?.features[feature] === true;
}

export type BillingFeatureAccess =
  | { success: true; userId: string }
  | { success: false; code: "UNAUTHENTICATED" | "FEATURE_REQUIRED"; message: string };

// Call inside paid Server Actions before work, alongside resource ownership checks.
export async function requireBillingFeature(feature: BillingFeature): Promise<BillingFeatureAccess> {
  const billing = await getCurrentUserBilling();
  if (!billing) {
    return { success: false, code: "UNAUTHENTICATED", message: "Your session has expired. Please sign in again." };
  }
  if (billing.features[feature] !== true) {
    return { success: false, code: "FEATURE_REQUIRED", message: "Your subscription does not include this feature. View plans to upgrade." };
  }
  return { success: true, userId: billing.userId };
}

// Optional detailed Billing API read. Errors propagate; an outage must not imply Free/Pro access.
// Never accept a client-supplied user ID or return this raw resource from a Server Action.
export async function getCurrentUserSubscription() {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) return null;
  const client = await clerkClient();
  return client.billing.getUserBillingSubscription(userId);
}
