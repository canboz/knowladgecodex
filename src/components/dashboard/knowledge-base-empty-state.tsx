import { BookOpen, FolderOpen, Sprout } from "lucide-react";
import { CreateKnowledgeBaseDialog } from "@/components/dashboard/create-knowledge-base-dialog";

export function KnowledgeBaseEmptyState() {
  return (
    <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background px-5 py-12 text-center sm:min-h-96">
      <div aria-hidden="true" className="relative mb-7 flex size-20 items-center justify-center">
        <span className="absolute inset-0 rotate-[-12deg] rounded-2xl border border-border bg-secondary" />
        <span className="relative flex size-16 rotate-6 items-center justify-center rounded-xl border border-border bg-card shadow-sm"><FolderOpen className="size-7 text-primary" /></span>
        <span className="absolute -right-2 -top-1 rounded-full border-4 border-border bg-secondary p-1.5"><Sprout className="size-4 text-primary" /></span>
      </div>
      <h3 className="text-xl font-medium tracking-tight">Big ideas start with a little space.</h3>
      <p className="mb-6 mt-3 max-w-sm text-sm leading-6 text-slate-500">Your knowledge bases will live here. A home for the notes, discoveries, and ideas you want to keep.</p>
      <CreateKnowledgeBaseDialog label="Create your first knowledge base" />
      <div className="mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><BookOpen className="size-3" />Keep ideas together</span><span className="flex items-center gap-1.5"><Sprout className="size-3" />Learn at your own pace</span></div>
    </div>
  );
}
