import "server-only";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { countNotesForUser } from "@/db/queries/notes";
import type { NoteUsage } from "@/types/billing";
import { BILLING_FEATURES, BILLING_PLANS, FREE_NOTE_LIMIT, type BillingFeature, type SubscriptionPlan } from "@/lib/billing/config";

export async function getNoteAccessLimitForUser(userId: string): Promise<number | null> {
  const billing = await getCurrentUserBilling();
  if (!billing || billing.userId !== userId) throw new Error("Authenticated billing identity required.");
  return billing.features[BILLING_FEATURES.unlimitedNotes] ? null : FREE_NOTE_LIMIT;
}

export type UserBilling = {
  userId: string;
  plan: SubscriptionPlan;
  features: Record<BillingFeature, boolean>;
};

export async function getNoteUsageForUser(userId: string): Promise<NoteUsage> {
  const billing = await getCurrentUserBilling();
  if (!billing || billing.userId !== userId) throw new Error("Authenticated billing identity required.");
  const noteCount = await countNotesForUser(userId);
  const noteLimit = billing.features[BILLING_FEATURES.unlimitedNotes] ? null : FREE_NOTE_LIMIT;
  return {
    plan: billing.plan,
    noteCount,
    noteLimit,
    canCreateNote: noteLimit === null || noteCount < noteLimit,
    canGenerateAiNotes: billing.features[BILLING_FEATURES.aiNoteGeneration],
  };
}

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

// Retrieve the public monthly Pro plan's ID from Clerk instead of hardcoding checkout IDs.
export async function getProCheckoutPlanId(): Promise<string | null> {
  const client = await clerkClient();
  let offset = 0;
  while (true) {
    const result = await client.billing.getPlanList({ payerType: "user", limit: 100, offset });
    const pro = result.data.find(plan => plan.slug === BILLING_PLANS.pro && plan.publiclyVisible && plan.fee);
    if (pro) return pro.id;
    offset += result.data.length;
    if (!result.data.length || offset >= result.totalCount) return null;
  }
}
