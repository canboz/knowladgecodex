import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <main id="workspace-content" className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10 lg:px-10" aria-busy="true">
      <span role="status" className="sr-only">Loading your dashboard</span>
      <div className="mb-8 space-y-3">
        <p className="text-[10px] font-semibold tracking-[0.17em] text-[#ac7554]">YOUR WORKSPACE</p>
        <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Your dashboard</h1>
        <Skeleton className="h-4 w-full max-w-md" />
      </div>
      <div aria-hidden="true" className="mb-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map(index => <Skeleton key={index} className="h-40 rounded-xl" />)}
      </div>
      <h2 className="mb-5 text-lg font-medium tracking-tight">Your knowledge bases</h2>
      <Skeleton aria-hidden="true" className="h-80 w-full rounded-xl sm:h-96" />
    </main>
  );
}
