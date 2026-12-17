import Link from "next/link";
import { ArrowLeft, BookOpen, FileText, FolderOpen, Zap } from "lucide-react";
import { CreateNoteDialog } from "@/components/knowledge-base/create-note-dialog";
import { NoteDialog } from "@/components/knowledge-base/note-dialog";
import { DeleteRestrictedNoteButton } from "@/components/knowledge-base/delete-restricted-note-button";
import { buttonVariants } from "@/components/ui/button";
import { SubscriptionUsage } from "@/components/billing/subscription-usage";
import { AiNoteGenerationButton } from "@/components/billing/ai-note-generation-button";
import type { NoteUsage } from "@/types/billing";
import { Card } from "@/components/ui/card";
import type { KnowledgeBaseDetails as Details } from "@/types/knowledge-base";

function formattedDate(date: Date) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function KnowledgeBaseDetails({ knowledgeBase, usage }: { knowledgeBase: Details; usage: NoteUsage }) {
  const noteCount = knowledgeBase.notes.length;
  const restrictedCount = knowledgeBase.restrictedNotes.length;

  return (
    <main id="workspace-content" className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
      <Link href="/dashboard#knowledge-bases" className="mb-8 inline-flex items-center gap-2 text-xs text-slate-500 hover:text-slate-900"><ArrowLeft className="size-3.5" />Back to knowledge bases</Link>
      <header className="mb-8 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8">
        <div className="mb-5 flex items-center justify-between gap-4">
          <span className="flex size-12 items-center justify-center rounded-xl bg-secondary text-primary"><FolderOpen className="size-6" /></span>
          <span className="flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1.5 text-xs text-primary"><FileText className="size-3.5" />{noteCount} {noteCount === 1 ? "note" : "notes"}</span>
        </div>
        <p className="mb-3 text-xs font-semibold tracking-[0.17em] text-primary">YOUR KNOWLEDGE BASE</p>
        <h1 className="break-words text-3xl font-medium tracking-tight sm:text-4xl">{knowledgeBase.title}</h1>
        <p className="mt-4 max-w-3xl whitespace-pre-wrap break-words text-sm leading-7 text-slate-500">{knowledgeBase.description || "A fresh space for your ideas. Add notes to start connecting the dots."}</p>
        <p className="mt-4 text-xs text-muted-foreground">Created <time dateTime={knowledgeBase.createdAt.toISOString()}>{formattedDate(knowledgeBase.createdAt)}</time></p>
        <div className="mt-6 flex flex-wrap gap-3" aria-describedby="knowledge-base-actions-status">
          <CreateNoteDialog knowledgeBaseId={knowledgeBase.id} disabled={!usage.canCreateNote} />
          <Link href={`/knowledge-base/${knowledgeBase.id}/quiz`} className={buttonVariants({ variant: "outline", className: "h-10 gap-2 px-4" })}><Zap className="size-4" />Start quiz</Link>
          <AiNoteGenerationButton hasAccess={usage.canGenerateAiNotes} knowledgeBaseId={knowledgeBase.id} />
        </div>
        <p id="knowledge-base-actions-status" className="mt-3 text-xs text-slate-500">{usage.canCreateNote ? "Save a question and answer, or practice your accessible notes." : "Your account has reached the Free note limit. Upgrade below to add more notes."}</p>
      </header>

      <SubscriptionUsage usage={usage} />

      <section aria-labelledby="notes-title">
        {restrictedCount > 0 && <div className="mb-5 rounded-xl border border-border bg-secondary p-5 text-sm leading-6 text-slate-600">Free includes access to your three oldest notes across all knowledge bases. {restrictedCount} {restrictedCount === 1 ? "note in this knowledge base is" : "notes in this knowledge base are"} preserved and restricted. <Link href="/pricing" className="font-medium underline underline-offset-4">Upgrade to Pro to access all notes.</Link></div>}
        <div className="mb-5 flex items-center justify-between gap-3"><h2 id="notes-title" tabIndex={-1} className="text-lg font-medium tracking-tight">Your notes <span className="ml-1 text-sm text-muted-foreground">({noteCount})</span></h2><span className="text-xs text-muted-foreground">Newest first</span></div>
        {noteCount ? (
          <div className="grid items-start gap-5 lg:grid-cols-2">
            {knowledgeBase.notes.map(note => (
              <Card key={note.id} className="min-w-0 gap-0 border border-border bg-card p-6 ring-0 hover:border-primary/25 hover:shadow-md">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold tracking-[0.13em] text-primary">QUESTION</p>
                  <NoteDialog mode="edit" note={{ id: note.id, question: note.question, answer: note.answer }} />
                </div>
                <h3 className="whitespace-pre-wrap break-words text-base font-medium leading-7">{note.question}</h3>
                <div className="my-5 rounded-xl border border-border bg-muted/30 p-4"><p className="mb-3 text-xs font-semibold tracking-[0.13em] text-primary">ANSWER</p><p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">{note.answer}</p></div>
                <p className="text-xs text-muted-foreground">Added <time dateTime={note.createdAt.toISOString()}>{formattedDate(note.createdAt)}</time></p>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex min-h-72 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background px-5 py-12 text-center">
            <span className="mb-5 rounded-xl bg-secondary p-4 text-primary"><BookOpen className="size-7" /></span>
            <h3 className="text-xl font-medium tracking-tight">{restrictedCount ? "No accessible notes in this knowledge base." : "No notes yet."}</h3>
            <p className="mt-3 max-w-sm text-sm leading-6 text-slate-500">{restrictedCount ? "Your accessible notes may be in another knowledge base. Upgrade to access these preserved notes." : "Your questions, discoveries, and ideas will live here. A little knowledge goes a long way."}</p>
            <div className="mt-6"><CreateNoteDialog knowledgeBaseId={knowledgeBase.id} disabled={!usage.canCreateNote} /></div>
          </div>
        )}
        {restrictedCount > 0 && <div className="mt-6 grid items-start gap-5 lg:grid-cols-2">
          {knowledgeBase.restrictedNotes.map(note => (
            <Card key={note.id} className="min-w-0 border border-border bg-background p-6 ring-0">
              <h3 className="font-medium">Restricted note</h3>
              <p className="text-sm text-slate-500">Your question and answer are preserved. Upgrade to Pro to view or edit this note.</p>
              <p className="text-xs text-muted-foreground">Added <time dateTime={note.createdAt.toISOString()}>{formattedDate(note.createdAt)}</time></p>
              <DeleteRestrictedNoteButton noteId={note.id} />
            </Card>
          ))}
        </div>}
      </section>
    </main>
  );
}

