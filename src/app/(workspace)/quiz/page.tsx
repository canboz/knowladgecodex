import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { ArrowRight, BookOpen, FolderOpen, Zap } from "lucide-react";
import { getKnowledgeBaseDashboard } from "@/services/knowledge-bases";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { PageSkeleton } from "@/components/shared/page-skeleton";

export const metadata: Metadata = { title: "Quizzes | Knowledge Base" };

async function QuizLibrary() {
  const { userId } = await auth.protect({ unauthenticatedUrl: "/sign-in" });
  const { knowledgeBases } = await getKnowledgeBaseDashboard(userId);
  return (
    <main id="workspace-content" className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
      <header className="mb-10"><p className="mb-3 text-xs font-semibold tracking-widest text-primary">PUT YOUR KNOWLEDGE TO WORK</p><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">A little practice. Lasting knowledge.</h1><p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground">Choose a collection, recall what you know, and review your answers at your own pace.</p></header>
      <div className="mb-8 flex items-start gap-4 rounded-xl border bg-secondary/40 p-5"><span className="rounded-lg bg-secondary p-2.5 text-primary"><Zap className="size-5" /></span><div><h2 className="font-medium">Your notes become your practice.</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">Reveal each answer, mark how you did, and see your results. Quizzes include the notes accessible on your plan.</p></div></div>
      <h2 className="mb-5 text-lg font-semibold">Choose a knowledge base <span className="ml-1 text-sm font-normal text-muted-foreground">({knowledgeBases.length})</span></h2>
      {knowledgeBases.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{knowledgeBases.map(base => <Card key={base.id} className="gap-0 border p-6 ring-0 hover:border-primary/30 hover:shadow-md"><div className="mb-5 flex items-center justify-between"><span className="rounded-xl bg-secondary p-3 text-primary"><FolderOpen className="size-5" /></span><span className="text-xs text-muted-foreground">{base.noteCount} {base.noteCount === 1 ? "note" : "notes"}</span></div><h3 className="break-words text-lg font-semibold">{base.title}</h3><p className="mb-6 mt-2 line-clamp-2 break-words text-sm leading-6 text-muted-foreground">{base.description || "Your next learning session starts here."}</p><Link href={base.noteCount ? `/knowledge-base/${base.id}/quiz` : `/knowledge-base/${base.id}`} className={buttonVariants({variant:base.noteCount ? "default" : "outline",className:"mt-auto w-full gap-2"})}>{base.noteCount ? "Start practice" : "Add your first note"}<ArrowRight className="size-4" /></Link></Card>)}</div> : <Card className="min-h-80 items-center justify-center border border-dashed p-8 text-center ring-0"><span className="rounded-2xl bg-secondary p-4 text-primary"><BookOpen className="size-8" /></span><h3 className="text-xl font-semibold">Your first quiz starts with a note.</h3><p className="max-w-sm text-sm leading-7 text-muted-foreground">Create a knowledge base and add questions and answers. Come back here when you are ready to practice.</p><Link href="/dashboard" className={buttonVariants({className:"gap-2"})}>Go to your workspace<ArrowRight className="size-4" /></Link></Card>}
    </main>
  );
}

export default function QuizPage() {
  return <Suspense fallback={<PageSkeleton label="Loading your quiz library" />}><QuizLibrary /></Suspense>;
}
