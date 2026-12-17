import { Skeleton } from "@/components/ui/skeleton";

export function PageSkeleton({ label = "Loading page", compact = false }: { label?: string; compact?: boolean }) {
  return (
    <main id="workspace-content" className="mx-auto w-full max-w-5xl space-y-6 px-5 py-10 sm:px-8" aria-busy="true">
      <span role="status" className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-6">
        <Skeleton className="h-10 w-full max-w-sm" />
        <Skeleton className="h-5 w-full max-w-lg" />
        <div className={compact ? "mx-auto max-w-md" : "grid gap-5 md:grid-cols-2"}>
          <Skeleton className="h-80 rounded-xl" />
          {!compact && <Skeleton className="h-80 rounded-xl" />}
        </div>
      </div>
    </main>
  );
}
