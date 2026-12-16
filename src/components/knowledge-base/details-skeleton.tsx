import { Skeleton } from "@/components/ui/skeleton";

export function KnowledgeBaseDetailsSkeleton() {
  return (
    <main id="workspace-content" className="mx-auto max-w-7xl space-y-6 px-5 py-8 sm:px-8 sm:py-10 lg:px-10" aria-busy="true">
      <span role="status" className="sr-only">Loading your knowledge base</span>
      <h1 className="text-3xl font-medium tracking-tight">Your knowledge base</h1>
      <Skeleton className="h-10 w-full max-w-lg" />
      <Skeleton className="h-16 w-full max-w-3xl" />
      <Skeleton className="h-10 w-40" />
      <div className="grid gap-5 lg:grid-cols-2"><Skeleton className="h-64 rounded-xl" /><Skeleton className="h-64 rounded-xl" /></div>
    </main>
  );
}
