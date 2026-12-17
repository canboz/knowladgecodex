"use client";

import { useSession } from "@clerk/nextjs";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function CheckoutSessionRefresh() {
  const { isLoaded, session } = useSession();
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    if (!session) {
      window.location.replace("/sign-in?redirect_url=%2Fbilling");
      return;
    }

    const activeSession = session;
    let cancelled = false;
    async function refreshSession() {
      try {
        // Checkout changes session claims. Await a fresh token before requesting
        // server-rendered billing or allowing mutations with the old session.
        const token = await activeSession.getToken({ skipCache: true });
        if (!token) throw new Error("Session unavailable");
        // A full navigation also discards prefetched UI from before checkout.
        if (!cancelled) window.location.replace("/billing");
      } catch {
        if (!cancelled) setFailed(true);
      }
    }
    void refreshSession();
    return () => { cancelled = true; };
  }, [isLoaded, session, attempt]);

  return (
    <Card className="border-border p-6 ring-0">
      <h1 className="text-2xl font-medium">Updating your subscription</h1>
      {failed ? (
        <>
          <p role="alert" className="text-sm text-muted-foreground">We couldn’t refresh your session. Try again to view your subscription.</p>
          <Button onClick={() => { setFailed(false); setAttempt(value => value + 1); }}>Try again</Button>
          <Link href="/sign-in?redirect_url=%2Fbilling" className="text-sm underline underline-offset-4">Sign in again</Link>
        </>
      ) : <p role="status" className="text-sm text-muted-foreground">Refreshing your account. This will only take a moment.</p>}
    </Card>
  );
}
