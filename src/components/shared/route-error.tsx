"use client";

import Link from "next/link";
import { useRef, useTransition } from "react";
import { CircleAlert, RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

export function RouteError({ retry }: { retry: () => void }) {
  const [pending, startTransition] = useTransition();
  const retrying = useRef(false);

  function recover() {
    if (retrying.current) return;
    retrying.current = true;
    startTransition(async () => {
      try { await retry(); } finally { retrying.current = false; }
    });
  }

  return (
    <main id="workspace-content" className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center" aria-busy={pending}>
      <CircleAlert aria-hidden="true" className="mb-5 size-10 text-primary" />
      <h1 ref={element => { element?.focus(); }} tabIndex={-1} className="text-3xl font-semibold tracking-tight">Something went wrong</h1>
      <p role="alert" className="mt-4 text-sm leading-7 text-muted-foreground">We couldn&apos;t load this page. Try again, or return home and continue from there.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button onClick={recover} disabled={pending}><RotateCcw aria-hidden="true" className="size-4" />{pending ? "Trying again…" : "Try again"}</Button>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>Return home</Link>
      </div>
    </main>
  );
}
