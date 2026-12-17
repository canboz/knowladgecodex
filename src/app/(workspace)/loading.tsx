import { Skeleton } from "@/components/ui/skeleton";

export default function WorkspaceLoading() {
  return (
    <main id="workspace-content" className="flex flex-1 items-center justify-center px-6 py-24" aria-busy="true">
      <span role="status" className="sr-only">Loading your workspace</span>
      <Skeleton className="h-40 w-full max-w-2xl" />
    </main>
  );
}
