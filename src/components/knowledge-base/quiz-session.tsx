"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, RotateCcw, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type QuizNote = { id: string; question: string; answer: string };

export function QuizSession({ notes, knowledgeBaseId }: { notes: QuizNote[]; knowledgeBaseId: string }) {
  const [index, setIndex] = useState(0);
  const [answerVisible, setAnswerVisible] = useState(false);
  const [answers, setAnswers] = useState<Record<string, "correct" | "incorrect">>({});
  const [finished, setFinished] = useState(false);
  const answerId = useId();
  const currentIndex = Math.min(index, Math.max(0, notes.length - 1));
  const note = notes[currentIndex];
  const correctCount = notes.filter(item => answers[item.id] === "correct").length;
  const incorrectCount = notes.filter(item => answers[item.id] === "incorrect").length;
  const answeredCount = correctCount + incorrectCount;

  if (!note) {
    return <p className="text-sm text-slate-500">No notes are available for this quiz.</p>;
  }

  function navigate(nextIndex: number) {
    setIndex(Math.max(0, Math.min(nextIndex, notes.length - 1)));
    setAnswerVisible(false);
  }

  function restart() {
    setIndex(0);
    setAnswerVisible(false);
    setAnswers({});
    setFinished(false);
  }

  if (finished) {
    return (
      <section aria-labelledby="quiz-results-title" className="mx-auto max-w-3xl space-y-6">
        <Card className="border border-border bg-card p-6 ring-0 sm:p-8">
          <h2 id="quiz-results-title" ref={element => { element?.focus(); }} tabIndex={-1} className="text-2xl font-medium tracking-tight">Quiz results</h2>
          <p className="text-sm text-slate-500">You have reviewed every question. Here is how you did.</p>
          <dl className="grid grid-cols-2 gap-3 sm:gap-5">
            {[
              ["Total questions", notes.length],
              ["Correct answers", correctCount],
              ["Incorrect answers", incorrectCount],
              ["Success percentage", `${Math.round((correctCount / notes.length) * 100)}%`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg bg-background p-4">
                <dt className="text-xs text-slate-500">{label}</dt>
                <dd className="mt-2 text-2xl font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-3">
            <Button type="button" className="h-10" onClick={restart}><RotateCcw className="size-4" />Restart Quiz</Button>
            <Link href={`/knowledge-base/${knowledgeBaseId}`} className={buttonVariants({ variant: "outline", className: "h-10" })}>Back to Knowledge Base</Link>
          </div>
        </Card>
      </section>
    );
  }

  return (
    <section aria-label="Quiz questions" className="space-y-6">
      <div className="space-y-3">
        <p role="status" className="text-sm text-slate-500">Question {currentIndex + 1} of {notes.length} · {answeredCount} answered</p>
        <div role="progressbar" aria-label="Quiz progress" aria-valuemin={0} aria-valuemax={notes.length} aria-valuenow={currentIndex + 1} aria-valuetext={`Question ${currentIndex + 1} of ${notes.length}`} className="h-2 overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${((currentIndex + 1) / notes.length) * 100}%` }} />
        </div>
      </div>
      <Card className="min-w-0 min-h-80 gap-0 border border-border bg-card p-6 ring-0 sm:p-8">
        <div aria-live="polite" aria-atomic="true">
          <p className="mb-3 text-xs font-semibold tracking-[0.13em] text-primary">QUESTION</p>
          <h2 className="whitespace-pre-wrap break-words text-xl font-semibold leading-8 sm:text-2xl sm:leading-9">{note.question}</h2>
        </div>
        <div id={answerId} aria-live="polite" aria-atomic="true" className="mt-6 rounded-xl border border-border bg-muted/30 p-5">
          {answerVisible ? (
            <>
              <p className="mb-3 text-xs font-semibold tracking-[0.13em] text-primary">ANSWER</p>
              <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">{note.answer}</p>
            </>
          ) : <p className="text-sm leading-7 text-slate-500">Think of your answer, then reveal it below.</p>}
        </div>
        <Button type="button" className="mt-6 h-10 self-start" aria-controls={answerId} aria-expanded={answerVisible} onClick={() => setAnswerVisible(visible => !visible)}>
          {answerVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}{answerVisible ? "Hide Answer" : "Show Answer"}
        </Button>
        {answerVisible && (
          <div role="group" aria-label="How did you do?" className="mt-5 space-y-3">
            <p className="text-sm text-slate-500">How did you do? Mark your answer to continue.</p>
            <div className="flex flex-wrap gap-3">
              <Button type="button" variant={answers[note.id] === "correct" ? "default" : "outline"} className="h-10" aria-pressed={answers[note.id] === "correct"} onClick={() => setAnswers(previous => ({ ...previous, [note.id]: "correct" }))}><Check className="size-4" />Correct</Button>
              <Button type="button" variant={answers[note.id] === "incorrect" ? "destructive" : "outline"} className="h-10" aria-pressed={answers[note.id] === "incorrect"} onClick={() => setAnswers(previous => ({ ...previous, [note.id]: "incorrect" }))}><X className="size-4" />Incorrect</Button>
            </div>
            <p role="status" className="text-sm text-slate-500">{answers[note.id] ? `Marked ${answers[note.id]}. You can change your choice before finishing.` : "Not yet marked."}</p>
          </div>
        )}
      </Card>
      <nav aria-label="Question navigation" className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="outline" className="h-10" disabled={currentIndex === 0} onClick={() => navigate(currentIndex - 1)}><ArrowLeft className="size-4" />Previous</Button>
        {currentIndex === notes.length - 1 ? (
          <Button type="button" className="h-10" disabled={answeredCount !== notes.length} onClick={() => setFinished(true)}>Show Results<Check className="size-4" /></Button>
        ) : (
          <Button type="button" variant="outline" className="h-10" disabled={!answers[note.id]} onClick={() => navigate(currentIndex + 1)}>Next<ArrowRight className="size-4" /></Button>
        )}
      </nav>
    </section>
  );
}
