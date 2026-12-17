import Link from "next/link";
import { Menu } from "lucide-react";
import { Suspense } from "react";
import { AppLogo } from "@/components/shared/app-logo";
import { AuthControls } from "@/components/shared/auth-controls";

export function SiteHeader() {
  return (
    <><a href="#workspace-content" className="sr-only fixed left-4 top-4 z-50 rounded-lg bg-card px-4 py-2 focus:not-sr-only">Skip to content</a><header className="sticky top-0 z-40 backdrop-blur-md border-b border-slate-200 bg-background text-slate-900">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-5 px-5 sm:px-8">
        <AppLogo />
        <nav aria-label="Main navigation" className="hidden items-center gap-8 text-sm text-slate-600 [&_a:hover]:text-primary md:flex">
          <Link href="/#features">Features</Link>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/pricing">Pricing</Link>
        </nav>
        <div className="hidden items-center gap-3 sm:flex">
          <Suspense fallback={<span className="text-xs">Loading account…</span>}><AuthControls /></Suspense>
        </div>
        <details className="relative md:hidden">
          <summary aria-label="Open navigation" className="cursor-pointer list-none rounded-lg border border-slate-200 p-2"><Menu className="size-5" /></summary>
          <nav aria-label="Mobile navigation" className="absolute right-0 top-12 z-30 flex w-52 flex-col gap-4 rounded-xl border bg-background p-5 text-sm shadow-lg">
            <Link href="/#features">Features</Link>
            <Link href="/#how-it-works">How it works</Link>
            <Link href="/pricing">Pricing</Link>
            <Suspense fallback={<span className="text-xs">Loading account…</span>}><AuthControls /></Suspense>
          </nav>
        </details>
      </div>
    </header></>
  );
}
