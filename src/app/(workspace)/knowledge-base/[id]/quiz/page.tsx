import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";
import { QuizSession } from "@/components/knowledge-base/quiz-session";
import { KnowledgeBaseDetailsSkeleton } from "@/components/knowledge-base/details-skeleton";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getKnowledgeBaseDetailsForUser } from "@/services/knowledge-bases";

export const metadata: Metadata = { title: "Quiz | Knowledge Base" };

type Props = { params: Promise<{ id: string }> };

async function QuizContent({ params }: Props) {
  const { userId } = await auth.protect({ unauthenticatedUrl: "/sign-in" });
  const { id } = await params;
  const knowledgeBase = await getKnowledgeBaseDetailsForUser(userId, id);
  if (!knowledgeBase) notFound();
  // Pass only the accessible question/answer payload to the interactive client.
  const notes = knowledgeBase.notes.map(({ id, question, answer }) => ({ id, question, answer }));

  return (
    <main id="workspace-content" className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8 sm:py-10">
      <Link href={`/knowledge-base/${knowledgeBase.id}`} className="mb-8 inline-flex items-center gap-2 text-xs text-stone-500 hover:text-stone-900"><ArrowLeft className="size-3.5" />Back to knowledge base</Link>
      <header className="mb-8">
        <p className="mb-3 text-[10px] font-semibold tracking-[0.17em] text-[#ac7554]">KNOWLEDGE QUIZ</p>
        <h1 className="break-words text-3xl font-medium tracking-tight">{knowledgeBase.title}</h1>
        <p className="mt-3 text-sm leading-7 text-stone-500">Practice one question at a time. Reveal each answer when you are ready.</p>
      </header>
      {notes.length ? <QuizSession key={`${knowledgeBase.id}:${notes.map(note => note.id).join(":")}`} knowledgeBaseId={knowledgeBase.id} notes={notes} /> : (
        <Card className="items-center border border-dashed border-[#dcd9ce] bg-[#f8f7f2] px-6 py-12 text-center ring-0">
          <BookOpen className="size-8 text-[#7d8966]" />
          <h2 className="text-xl font-medium">No accessible notes to quiz</h2>
          <p className="max-w-sm text-sm leading-6 text-stone-500">{knowledgeBase.restrictedNotes.length ? "Free includes only your three oldest notes across all knowledge bases. These notes are preserved and require Pro access." : "Add a question and answer to this knowledge base to start practicing."}</p>
          {knowledgeBase.restrictedNotes.length > 0 && <Link href="/pricing" className={buttonVariants()}>Upgrade to Pro</Link>}
          <Link href={`/knowledge-base/${knowledgeBase.id}`} className={buttonVariants({ variant: "outline" })}>Back to notes</Link>
        </Card>
      )}
    </main>
  );
}

export default function KnowledgeBaseQuizPage({ params }: Props) {
  return <Suspense fallback={<KnowledgeBaseDetailsSkeleton />}><QuizContent params={params} /></Suspense>;
}
