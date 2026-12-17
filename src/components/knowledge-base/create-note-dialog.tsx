"use client";

import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Plus } from "lucide-react";
import { toast } from "sonner";
import { createNote } from "@/actions/notes";
import { createNoteSchema, type NoteFieldErrors } from "@/schemas/note";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function CreateNoteDialog({ knowledgeBaseId }: { knowledgeBaseId: string }) {
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [errors, setErrors] = useState<NoteFieldErrors>({});
  const [serverError, setServerError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const submitting = useRef(false);

  function changeOpen(next: boolean) {
    if (submitting.current) return;
    setOpen(next);
    setQuestion("");
    setAnswer("");
    setErrors({});
    setServerError(undefined);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setServerError(undefined);
    const parsed = createNoteSchema.safeParse({ knowledgeBaseId, question, answer });
    if (!parsed.success) {
      setErrors(parsed.error.flatten().fieldErrors);
      toast.error("Please check the note details.");
      return;
    }
    setErrors({});
    submitting.current = true;
    startTransition(async () => {
      try {
        const result = await createNote(parsed.data);
        if (!result.success) {
          setErrors(result.fieldErrors ?? {});
          setServerError(result.message);
          toast.error(result.message);
          if (result.code === "UNAUTHENTICATED") router.replace("/sign-in");
          return;
        }
        submitting.current = false;
        changeOpen(false);
        toast.success("Note created.");
        // The action revalidates the notes page and returns its refreshed server UI.
      } catch {
        const message = "Something went wrong. Please try again.";
        setServerError(message);
        toast.error(message);
      } finally {
        submitting.current = false;
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger render={<Button className="h-10 gap-2 px-4" />}><Plus className="size-4" />Add Note</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg" showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>Add Note</DialogTitle>
          <DialogDescription>Save a question and answer to your knowledge base.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-5" aria-busy={pending}>
          <div className="space-y-2">
            <Label htmlFor={`${id}-question`}>Question (required)</Label>
            <Textarea id={`${id}-question`} name="question" value={question} onChange={event => setQuestion(event.target.value)} placeholder="What would you like to remember?" rows={3} maxLength={10_000} required disabled={pending} aria-invalid={Boolean(errors.question)} aria-describedby={errors.question ? `${id}-question-error` : undefined} />
            {errors.question && <p id={`${id}-question-error`} role="alert" className="text-xs text-destructive">{errors.question[0]}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-answer`}>Answer (required)</Label>
            <Textarea id={`${id}-answer`} name="answer" value={answer} onChange={event => setAnswer(event.target.value)} placeholder="Write your answer here." rows={6} maxLength={50_000} required disabled={pending} aria-invalid={Boolean(errors.answer)} aria-describedby={errors.answer ? `${id}-answer-error` : undefined} />
            {errors.answer && <p id={`${id}-answer-error`} role="alert" className="text-xs text-destructive">{errors.answer[0]}</p>}
          </div>
          {serverError && <p role="alert" className="text-sm text-destructive">{serverError}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={() => changeOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />}{pending ? "Creating..." : "Create Note"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
