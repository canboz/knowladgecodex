import Link from "next/link";
import { FolderSearch } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default function KnowledgeBaseNotFound() {
  return (
    <main id="workspace-content" className="flex min-h-[65vh] flex-col items-center justify-center px-6 py-16 text-center">
      <span className="mb-6 rounded-2xl bg-secondary p-4 text-primary"><FolderSearch className="size-8" /></span>
      <p className="mb-3 text-xs font-medium tracking-widest text-muted-foreground">404</p>
      <h1 className="text-3xl font-medium tracking-tight">Knowledge base not found</h1>
      <p className="mb-7 mt-4 max-w-sm text-sm leading-6 text-slate-500">This knowledge base is unavailable or you don’t have permission to view it.</p>
      <Link href="/dashboard" className={buttonVariants({ className: "h-10 px-5" })}>Back to dashboard</Link>
    </main>
  );
}
