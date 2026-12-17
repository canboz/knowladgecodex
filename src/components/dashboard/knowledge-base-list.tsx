import Link from "next/link";
import { ArrowUpRight, FileText, FolderOpen } from "lucide-react";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { KnowledgeBaseDialog } from "@/components/dashboard/knowledge-base-dialog";
import { DeleteKnowledgeBaseDialog } from "@/components/dashboard/delete-knowledge-base-dialog";
import type { KnowledgeBaseSummary } from "@/types/knowledge-base";
import { CreateNoteDialog } from "@/components/knowledge-base/create-note-dialog";

export function KnowledgeBaseList({ knowledgeBases, canCreateNote }: { knowledgeBases: KnowledgeBaseSummary[]; canCreateNote: boolean }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {knowledgeBases.map(base => (
          <Card key={base.id} className="h-full min-w-0 gap-0 border border-border bg-card p-5 ring-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md motion-reduce:transform-none">
            <div className="mb-5 flex items-center justify-between gap-3"><span className="rounded-lg bg-secondary p-2.5 text-primary"><FolderOpen className="size-5" /></span><span className="flex items-center gap-1.5 text-xs text-slate-500"><FileText className="size-3.5" />{base.noteCount} {base.noteCount === 1 ? "note" : "notes"}</span></div>
            <h3 className="break-words text-base font-medium tracking-tight">{base.title}</h3>
            <p className="mb-5 mt-2 line-clamp-3 break-words text-sm leading-6 text-slate-500">{base.description || "A fresh space for your ideas."}</p>
            <p className="mt-auto border-t border-slate-100 pt-3 text-xs text-slate-500">Created <time dateTime={base.createdAt.toISOString()}>{base.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</time></p>
            <Link href={`/knowledge-base/${base.id}`} aria-label={`Open knowledge base: ${base.title}`} className={buttonVariants({ variant: "outline", className: "mt-4 w-full gap-2" })}>Open knowledge base <ArrowUpRight className="size-3.5" /></Link>
            <div className="mt-2 flex flex-wrap justify-end gap-2">
              <CreateNoteDialog knowledgeBaseId={base.id} disabled={!canCreateNote} />
              <KnowledgeBaseDialog mode="edit" knowledgeBase={{ id: base.id, title: base.title, description: base.description }} />
              <DeleteKnowledgeBaseDialog knowledgeBase={{ id: base.id, title: base.title }} />
            </div>
          </Card>
      ))}
    </div>
  );
}
