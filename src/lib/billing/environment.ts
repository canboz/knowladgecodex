import "server-only";

// Opt in only after enabling User Billing and publishing the plans in Clerk.
export function isBillingEnabled(): boolean {
  return process.env.CLERK_BILLING_ENABLED === "true";
}
