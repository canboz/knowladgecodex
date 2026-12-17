import type { Metadata } from "next";
import { CheckoutSessionRefresh } from "@/components/billing/checkout-session-refresh";

export const metadata: Metadata = { title: "Updating your subscription | Knowledge Base" };

export default function CheckoutCompletePage() {
  return (
    <main id="workspace-content" className="mx-auto w-full max-w-xl px-5 py-16 sm:px-8">
      <CheckoutSessionRefresh />
    </main>
  );
}
