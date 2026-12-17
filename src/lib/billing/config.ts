export const BILLING_PLANS = { free: "free", pro: "pro" } as const;
export const FREE_NOTE_LIMIT = 3;

export const BILLING_FEATURES = {
  unlimitedNotes: "unlimited_notes",
  aiNoteGeneration: "ai_note_generation",
} as const;

export type BillingFeature = typeof BILLING_FEATURES[keyof typeof BILLING_FEATURES];
export type SubscriptionPlan = "free" | "pro" | "unknown";
