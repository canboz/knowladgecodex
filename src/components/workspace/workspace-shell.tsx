import Link from "next/link";
import { ArrowUpRight, Sparkles, Sprout } from "lucide-react";
import { Suspense } from "react";
import { AppLogo } from "@/components/shared/app-logo";
import { AccountButton } from "@/components/shared/account-button";
import { Skeleton } from "@/components/ui/skeleton";
import { MobileNavigation } from "@/components/workspace/mobile-navigation";
import { WorkspaceNav } from "@/components/workspace/workspace-nav";

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <a href="#workspace-content" className="sr-only fixed left-4 top-4 z-50 rounded-lg bg-white px-4 py-2 focus:not-sr-only">Skip to content</a>
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-border bg-card p-6 lg:flex">
        <AppLogo href="/dashboard" />
        <div className="mb-5 mt-10 flex items-center gap-3 rounded-xl border border-border bg-background p-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary"><Sprout className="size-5" /></span>
          <div><p className="text-xs font-medium">Personal workspace</p><p className="mt-1 text-xs text-slate-500">A little room to grow</p></div>
        </div>
        <p className="mb-3 px-3 text-xs font-semibold tracking-[0.18em] text-muted-foreground">YOUR LIBRARY</p>
        <Suspense fallback={<Skeleton className="h-32 w-full" />}><WorkspaceNav /></Suspense>
        <div className="mt-auto rounded-xl border border-border bg-secondary p-4">
          <Sparkles className="mb-3 size-5 text-primary" /><p className="text-sm font-medium">Make room for more.</p>
          <p className="mb-4 mt-2 text-xs leading-5 text-slate-500">Explore what’s next for your growing knowledge.</p>
          <Link href="/pricing" className="flex items-center justify-between text-xs font-medium text-primary">Plans & pricing <ArrowUpRight className="size-3.5" /></Link>
        </div>
        <Link href="/" className="mt-5 px-3 text-xs text-slate-500 hover:text-slate-900">← Back to home</Link>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-20 bg-card/95 backdrop-blur-md flex min-h-20 items-center justify-between gap-3 border-b border-border px-5 sm:px-8 lg:px-10">
          <div className="flex min-w-0 items-center gap-3"><MobileNavigation /><span className="lg:hidden"><AppLogo href="/dashboard" /></span><span className="hidden text-sm text-slate-500 lg:inline">Workspace / Your library</span></div>
          <div className="flex shrink-0 items-center gap-5"><Link href="/pricing" className="hidden text-xs text-slate-500 hover:text-slate-900 sm:inline">Pricing <ArrowUpRight className="ml-1 inline size-3" /></Link><Suspense fallback={<Skeleton className="size-9 rounded-full" />}><AccountButton /></Suspense></div>
        </header>
        {children}
      </div>
    </div>
  );
}
