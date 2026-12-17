import type { SubscriptionPlan } from "@/lib/billing/config";

export type NoteUsage = {
  plan: SubscriptionPlan;
  noteCount: number;
  noteLimit: number | null;
  canCreateNote: boolean;
  canGenerateAiNotes: boolean;
};
