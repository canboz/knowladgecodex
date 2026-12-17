import Link from "next/link";
import { ArrowRight, BookOpen, FileText, FolderOpen, FolderCheck, Folder, Lightbulb, Sparkles, Zap } from "lucide-react";
import { SummaryCard } from "@/components/dashboard/summary-card";
import { KnowledgeBaseEmptyState } from "@/components/dashboard/knowledge-base-empty-state";
import { CreateKnowledgeBaseDialog } from "@/components/dashboard/create-knowledge-base-dialog";
import { KnowledgeBaseList } from "@/components/dashboard/knowledge-base-list";
import type { KnowledgeBaseDashboard } from "@/types/knowledge-base";
import type { NoteUsage } from "@/types/billing";
import { SubscriptionUsage } from "@/components/billing/subscription-usage";
import { AiNoteGenerationButton } from "@/components/billing/ai-note-generation-button";

const summaries = [
  { key: "knowledgeBaseCount", title: "Knowledge bases", description: "Your personal collections", icon: FolderOpen, color: "bg-secondary text-primary" },
  { key: "noteCount", title: "Notes collected", description: "Across all your knowledge bases", icon: FileText, color: "bg-secondary text-primary" },
  { key: "populatedBaseCount", title: "Bases with notes", description: "Collections with something to revisit", icon: FolderCheck, color: "bg-secondary text-primary" },
  { key: "emptyBaseCount", title: "Empty bases", description: "Ready for your next idea", icon: Folder, color: "bg-secondary text-primary" },
] as const;

export function DashboardOverview({ knowledgeBases, noteCount, populatedBaseCount, emptyBaseCount, usage }: KnowledgeBaseDashboard & { usage: NoteUsage }) {
  const totals = { knowledgeBaseCount: knowledgeBases.length, noteCount, populatedBaseCount, emptyBaseCount };
  return (
    <main id="workspace-content" className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-3 text-xs font-semibold tracking-[0.17em] text-primary">YOUR WORKSPACE</p><h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Your knowledge, organized.</h1><p className="mt-3 text-sm leading-6 text-slate-500">Manage your collections, capture ideas, and keep learning.</p></div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs text-primary"><span className="size-1.5 rounded-full bg-primary" />Personal workspace</span>
      </div>
      <section aria-label="Workspace summary" className="mb-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaries.map(({ key, ...summary }) => <SummaryCard key={key} {...summary} value={totals[key]} />)}
      </section>
      <SubscriptionUsage usage={usage} />
      <div className="mb-8"><AiNoteGenerationButton hasAccess={usage.canGenerateAiNotes} /></div>
      <section id="knowledge-bases" className="scroll-mt-6" aria-labelledby="knowledge-bases-title">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4"><div><h2 id="knowledge-bases-title" tabIndex={-1} className="text-lg font-medium tracking-tight">Your knowledge bases <span className="ml-1 text-sm text-muted-foreground">({knowledgeBases.length})</span></h2><p className="mt-1 text-xs text-slate-500">Good things grow when you give them a home.</p></div><CreateKnowledgeBaseDialog /></div>
        {knowledgeBases.length ? <KnowledgeBaseList knowledgeBases={knowledgeBases} canCreateNote={usage.canCreateNote} /> : <KnowledgeBaseEmptyState />}
      </section>
      <section aria-labelledby="learning-loop-title" className="mt-7 rounded-xl border border-border bg-secondary p-6">
        <div className="mb-6 flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary"><Lightbulb className="size-4" /></span><div><h2 id="learning-loop-title" className="text-sm font-medium">Find your learning rhythm.</h2><p className="mt-1 text-xs text-slate-500">A simple loop. A little more knowledge.</p></div><Link href="/#how-it-works" className="ml-auto rounded p-2 text-primary hover:bg-secondary"><ArrowRight className="size-4" /><span className="sr-only">Learn how Knowledge Base works</span></Link></div>
        <div className="grid gap-5 sm:grid-cols-3">{[{ icon: BookOpen, title: "Collect what matters", text: "Bring your notes and ideas together." }, { icon: Sparkles, title: "Connect the dots", text: "Let AI help turn a spark into a starting point." }, { icon: Zap, title: "Make it stick", text: "Revisit what you know with interactive quizzes." }].map(({ icon: Icon, title, text }, index) => <div key={title} className="flex gap-3"><span className="mt-0.5 font-mono text-xs text-primary">0{index + 1}</span><div><h3 className="flex items-center gap-2 text-xs font-medium"><Icon className="size-3 text-primary" />{title}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{text}</p></div></div>)}</div>
      </section>
      <p className="mt-8 text-center text-xs text-muted-foreground">One note at a time. One connection closer.</p>
    </main>
  );
}
