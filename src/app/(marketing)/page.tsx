import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Check, CheckCheck, ChevronRight, FileText, FolderOpen, Layers, Sparkles, Zap } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AppLogo } from "@/components/shared/app-logo";

export const metadata: Metadata = {
  title: "Knowledge Base | Turn what you save into what you know",
  description: "Organize your notes, connect your ideas, and build lasting knowledge with interactive quizzes and AI.",
};

const features = [
  { icon: FolderOpen, title: "A place for every idea", text: "Bring your questions, notes, and discoveries into focused knowledge bases. Find your thinking right where you left it." },
  { icon: Zap, title: "Learn beyond the page", text: "Turn your notes into interactive quizzes. Test your recall, review your answers, and see what needs another look." },
  { icon: Sparkles, title: "A head start with AI", text: "Generate question-and-answer notes on a topic, then refine them with your own perspective. Available with Pro." },
];

function WorkspacePreview() {
  return (
    <div className="relative mx-auto w-full max-w-xl" aria-label="Illustrative workspace preview">
      <div className="overflow-hidden rounded-2xl border bg-card shadow-2xl shadow-primary/10">
        <div className="flex items-center justify-between border-b bg-muted/40 px-5 py-4"><div className="flex gap-1.5" aria-hidden="true"><span className="size-2 rounded-full bg-slate-300" /><span className="size-2 rounded-full bg-slate-300" /><span className="size-2 rounded-full bg-slate-300" /></div><span className="text-xs text-muted-foreground">Your personal workspace</span><Layers className="size-4 text-muted-foreground" /></div>
        <div className="flex">
          <aside className="hidden w-36 shrink-0 border-r bg-muted/20 px-3 py-6 sm:block"><p className="mb-6 px-2 text-xs font-semibold">MY WORKSPACE</p><div className="space-y-2 text-xs"><p className="flex items-center gap-2 rounded-lg bg-secondary p-2.5 font-medium text-primary"><FolderOpen className="size-4" />My knowledge</p><p className="flex items-center gap-2 p-2.5 text-muted-foreground"><Zap className="size-4" />Quizzes</p></div><p className="mt-9 px-2 text-xs text-muted-foreground">One idea at a time.</p></aside>
          <div className="min-w-0 flex-1 p-5 sm:p-7"><p className="mb-6 flex items-center gap-1 text-xs text-muted-foreground">My knowledge <ChevronRight className="size-3" /> Design</p><span className="inline-flex size-11 items-center justify-center rounded-xl bg-secondary text-primary"><BookOpen className="size-5" /></span><h2 className="mt-4 text-xl font-semibold tracking-tight">Ideas worth keeping.</h2><p className="mt-2 text-xs leading-5 text-muted-foreground">A collection of things that change how I think.</p><div className="mb-1 mt-6 flex items-center justify-between border-b pb-3"><span className="text-xs font-semibold text-primary">All notes</span><Badge variant="secondary">3 notes</Badge></div>{["Design with intention", "Small details, better experiences", "Learning how to learn"].map((title, i) => <div key={title} className="flex items-center gap-3 border-b py-4 last:border-0"><span className="rounded-lg bg-muted p-2 text-muted-foreground"><FileText className="size-4" /></span><div className="min-w-0"><p className="text-xs font-medium">{title}</p><p className="mt-1 text-xs text-muted-foreground">Note 0{i + 1}</p></div><ChevronRight className="ml-auto size-3 shrink-0 text-muted-foreground" /></div>)}</div>
        </div>
      </div>
      <div className="relative ml-auto mr-4 -mt-3 flex w-fit items-center gap-3 rounded-xl border bg-card p-4 shadow-lg sm:-mr-3"><span className="rounded-full bg-emerald-50 p-2 text-emerald-600"><CheckCheck className="size-5" /></span><div><p className="text-xs font-semibold">Saved today. Remembered tomorrow.</p><p className="mt-1 text-xs text-muted-foreground">Make your next learning session count.</p></div></div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <>
      <main id="workspace-content">
        <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-2 lg:gap-16 lg:py-28">
          <div><Badge variant="outline" className="mb-6 gap-2 rounded-full bg-card px-3 py-1.5 text-muted-foreground"><Sparkles className="size-3.5 text-primary" /> A clearer space for a curious mind</Badge><h1 className="text-4xl leading-[1.12] font-semibold tracking-tight sm:text-5xl lg:text-6xl">Turn what you save<br className="hidden sm:block" /> into <span className="text-primary">what you know.</span></h1><p className="mt-6 max-w-lg text-base leading-8 text-muted-foreground sm:text-lg">Your ideas deserve a place to grow. Organize your notes, connect the dots, and make learning part of your everyday.</p><div className="mt-8 flex flex-wrap gap-3"><Link href="/sign-up" className={buttonVariants({ className: "h-12 gap-3 px-6" })}>Start your knowledge base<ArrowRight className="size-4" /></Link><Link href="#how-it-works" className={buttonVariants({ variant: "outline", className: "h-12 px-6" })}>See how it works</Link></div><p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground"><Check className="size-4 text-primary" />Free to start<span className="mx-1">·</span>No credit card required</p></div>
          <WorkspacePreview />
        </section>
        <div className="border-y bg-card"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-12 gap-y-4 px-6 py-6 text-sm text-muted-foreground"><span className="text-xs font-semibold tracking-widest">BUILT FOR YOUR NEXT IDEA</span>{["Independent thinkers", "Lifelong learners", "Curious teams"].map(label => <span key={label} className="flex items-center gap-2"><Check className="size-4 text-primary" />{label}</span>)}</div></div>
        <section id="features" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24"><div className="mb-12 max-w-2xl"><p className="mb-3 text-xs font-semibold tracking-widest text-primary">LESS FRICTION. MORE FOCUS.</p><h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Everything your knowledge needs.</h2><p className="mt-4 leading-7 text-muted-foreground">From the first spark to the moment it clicks. Keep your learning in one connected workspace.</p></div><div className="grid gap-5 md:grid-cols-3">{features.map(({ icon: Icon, title, text }, i) => <Card key={title} className="gap-0 border p-7 ring-0 transition-all hover:-translate-y-1 hover:border-primary/30 hover:shadow-md motion-reduce:transform-none"><div className="mb-7 flex items-center justify-between"><span className="rounded-xl bg-secondary p-3 text-primary"><Icon className="size-5" /></span><span className="text-xs text-muted-foreground">0{i + 1}</span></div><h3 className="text-lg font-semibold tracking-tight">{title}</h3><p className="mt-3 text-sm leading-7 text-muted-foreground">{text}</p></Card>)}</div></section>
        <section id="how-it-works" className="scroll-mt-20 border-y bg-card px-5 py-20 sm:px-8"><div className="mx-auto max-w-7xl"><div className="mb-12 text-center"><p className="mb-3 text-xs font-semibold tracking-widest text-primary">A SIMPLE LEARNING LOOP</p><h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Capture. Connect. Remember.</h2></div><div className="grid gap-10 md:grid-cols-3">{[{title:"Create a collection",text:"Start a knowledge base for a subject, project, or anything you want to understand."},{title:"Build your knowledge",text:"Add questions and answers as you learn, or generate a starting point with AI."},{title:"Put it into practice",text:"Quiz yourself on your notes. Review your results and return to what matters."}].map(({title,text},i)=><div key={title} className="flex gap-4"><span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-primary">{i+1}</span><div><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-7 text-muted-foreground">{text}</p></div></div>)}</div></div></section>
        <section id="pricing" className="mx-auto max-w-7xl px-5 py-20 sm:px-8"><div className="flex flex-col items-start justify-between gap-8 rounded-2xl border bg-secondary/50 p-8 sm:p-12 md:flex-row md:items-center"><div><h2 className="text-3xl font-semibold tracking-tight">A little space. A lot of possibility.</h2><p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">Start for free with three notes. Explore Pro when you need unlimited notes and AI to help you go further.</p></div><Link href="/pricing" className={buttonVariants({ className:"h-12 gap-3 px-6" })}>Explore plans<ArrowRight className="size-4" /></Link></div></section>
      </main>
      <footer className="border-t bg-card px-5 py-8 sm:px-8"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 sm:flex-row sm:items-center"><AppLogo /><p className="text-xs text-muted-foreground">© 2026 Knowledge Base</p><nav aria-label="Footer navigation" className="flex gap-6 text-sm text-muted-foreground"><Link href="/#features" className="hover:text-primary">Features</Link><Link href="/pricing" className="hover:text-primary">Pricing</Link><Link href="/sign-in" className="hover:text-primary">Sign in</Link></nav></div></footer>
    </>
  );
}
