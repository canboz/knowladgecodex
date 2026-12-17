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
  { key: "knowledgeBaseCount", title: "Knowledge bases", description: "Your personal collections", icon: FolderOpen, color: "bg-[#eceee2] text-[#7d8966]" },
  { key: "noteCount", title: "Notes collected", description: "Across all your knowledge bases", icon: FileText, color: "bg-[#f8e9dc] text-[#c28657]" },
  { key: "populatedBaseCount", title: "Bases with notes", description: "Collections with something to revisit", icon: FolderCheck, color: "bg-[#f4edda] text-[#b59a53]" },
  { key: "emptyBaseCount", title: "Empty bases", description: "Ready for your next idea", icon: Folder, color: "bg-[#eee7f3] text-[#9a80b0]" },
] as const;

export function DashboardOverview({ knowledgeBases, noteCount, populatedBaseCount, emptyBaseCount, usage }: KnowledgeBaseDashboard & { usage: NoteUsage }) {
  const totals = { knowledgeBaseCount: knowledgeBases.length, noteCount, populatedBaseCount, emptyBaseCount };
  return (
    <main id="workspace-content" className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-3 text-[10px] font-semibold tracking-[0.17em] text-[#ac7554]">A LITTLE WISER, EVERY DAY</p><h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Welcome to your <span className="font-serif italic text-[#d06b44]">space.</span></h1><p className="mt-3 text-sm leading-6 text-stone-500">Collect a thought. Make a connection. See where your curiosity takes you.</p></div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dedfce] bg-[#eff1e7] px-3 py-1 text-[10px] text-[#768260]"><span className="size-1.5 rounded-full bg-[#899673]" />Personal workspace</span>
      </div>
      <section aria-label="Workspace summary" className="mb-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaries.map(({ key, ...summary }) => <SummaryCard key={key} {...summary} value={totals[key]} />)}
      </section>
      <SubscriptionUsage usage={usage} />
      <div className="mb-8"><AiNoteGenerationButton hasAccess={usage.canGenerateAiNotes} /></div>
      <section id="knowledge-bases" className="scroll-mt-6" aria-labelledby="knowledge-bases-title">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4"><div><h2 id="knowledge-bases-title" className="text-lg font-medium tracking-tight">Your knowledge bases <span className="ml-1 text-sm text-stone-400">({knowledgeBases.length})</span></h2><p className="mt-1 text-xs text-stone-500">Good things grow when you give them a home.</p></div><CreateKnowledgeBaseDialog /></div>
        {knowledgeBases.length ? <KnowledgeBaseList knowledgeBases={knowledgeBases} canCreateNote={usage.canCreateNote} /> : <KnowledgeBaseEmptyState />}
      </section>
      <section aria-labelledby="learning-loop-title" className="mt-7 rounded-xl border border-[#e3e4d7] bg-[#f0f1e9] p-6">
        <div className="mb-6 flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-[#e4e8d8] text-[#7b8865]"><Lightbulb className="size-4" /></span><div><h2 id="learning-loop-title" className="text-sm font-medium">Find your learning rhythm.</h2><p className="mt-1 text-xs text-stone-500">A simple loop. A little more knowledge.</p></div><Link href="/#how-it-works" className="ml-auto rounded p-2 text-[#7b8865] hover:bg-[#e4e8d8]"><ArrowRight className="size-4" /><span className="sr-only">Learn how Knowledge Base works</span></Link></div>
        <div className="grid gap-5 sm:grid-cols-3">{[{ icon: BookOpen, title: "Collect what matters", text: "Bring your notes and ideas together." }, { icon: Sparkles, title: "Connect the dots", text: "Let AI help turn a spark into a starting point." }, { icon: Zap, title: "Make it stick", text: "Revisit what you know with interactive quizzes." }].map(({ icon: Icon, title, text }, index) => <div key={title} className="flex gap-3"><span className="mt-0.5 font-mono text-[10px] text-[#a2aa92]">0{index + 1}</span><div><h3 className="flex items-center gap-2 text-xs font-medium"><Icon className="size-3 text-[#899575]" />{title}</h3><p className="mt-2 text-[11px] leading-5 text-stone-500">{text}</p></div></div>)}</div>
      </section>
      <p className="mt-8 text-center text-[10px] text-stone-400">One note at a time. One connection closer.</p>
    </main>
  );
}
