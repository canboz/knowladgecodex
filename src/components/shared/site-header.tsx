import Link from "next/link";
import { Menu } from "lucide-react";
import { Suspense } from "react";
import { AppLogo } from "@/components/shared/app-logo";
import { AuthControls } from "@/components/shared/auth-controls";

export function SiteHeader() {
  return (
    <header className="border-b border-stone-200 bg-[#fbfaf7] text-stone-900">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-5 px-5 sm:px-8">
        <AppLogo />
        <nav aria-label="Main navigation" className="hidden items-center gap-8 text-sm text-stone-600 md:flex">
          <Link href="/#features">Features</Link>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#pricing">Pricing</Link>
        </nav>
        <div className="hidden items-center gap-3 sm:flex">
          <Suspense fallback={<span className="text-xs">Loading account…</span>}><AuthControls /></Suspense>
        </div>
        <details className="relative md:hidden">
          <summary aria-label="Open navigation" className="cursor-pointer list-none rounded-lg border border-stone-200 p-2"><Menu className="size-5" /></summary>
          <nav aria-label="Mobile navigation" className="absolute right-0 top-12 z-30 flex w-52 flex-col gap-4 rounded-xl border bg-[#fbfaf7] p-5 text-sm shadow-lg">
            <Link href="/#features">Features</Link>
            <Link href="/#how-it-works">How it works</Link>
            <Link href="/#pricing">Pricing</Link>
            <Suspense fallback={<span className="text-xs">Loading account…</span>}><AuthControls /></Suspense>
          </nav>
        </details>
      </div>
    </header>
  );
}
