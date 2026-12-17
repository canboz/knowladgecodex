"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Ellipsis, LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { DeleteNoteDialog } from "./delete-note-dialog";
import { toast } from "sonner";
import { createNote, updateNote } from "@/actions/notes";
import { createNoteSchema, updateNoteSchema, type NoteFieldErrors } from "@/schemas/note";
import type { Note } from "@/db/schema";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Props = { mode: "create"; knowledgeBaseId: string; disabled?: boolean } | { mode: "edit"; note: Pick<Note, "id" | "question" | "answer"> };

export function NoteDialog(props: Props) {
  const editing = props.mode === "edit";
  const initialQuestion = editing ? props.note.question : "";
  const initialAnswer = editing ? props.note.answer : "";
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [question, setQuestion] = useState(initialQuestion);
  const [answer, setAnswer] = useState(initialAnswer);
  const [errors, setErrors] = useState<NoteFieldErrors>({});
  const [serverError, setServerError] = useState<string>();
  const [limitReached, setLimitReached] = useState(false);
  const [pending, startTransition] = useTransition();
  const submitting = useRef(false);
  const menuTrigger = useRef<HTMLButtonElement>(null);

  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (Object.keys(errors).length) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  function changeOpen(next: boolean) {
    if (submitting.current) return;
    if (next && !editing && props.disabled) return;
    setOpen(next);
    setQuestion(initialQuestion);
    setAnswer(initialAnswer);
    setErrors({});
    setServerError(undefined);
    setLimitReached(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (!editing && props.disabled) return;
    setServerError(undefined);
    const parsed = editing
      ? updateNoteSchema.safeParse({ noteId: props.note.id, question, answer })
      : createNoteSchema.safeParse({ knowledgeBaseId: props.knowledgeBaseId, question, answer });
    if (!parsed.success) {
      setErrors(parsed.error.flatten().fieldErrors);
      toast.error("Please check the note details.");
      return;
    }
    setErrors({});
    submitting.current = true;
    startTransition(async () => {
      try {
        const result = "noteId" in parsed.data
          ? await updateNote(parsed.data)
          : await createNote(parsed.data);
        if (!result.success) {
          setLimitReached(result.code === "NOTE_LIMIT_REACHED");
          setErrors(result.fieldErrors ?? {});
          setServerError(result.message);
          toast.error(result.message);
          if (result.code === "UNAUTHENTICATED") router.replace("/sign-in");
          return;
        }
        submitting.current = false;
        changeOpen(false);
        toast.success(editing ? "Note updated." : "Note created.");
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
    <>
    <Dialog open={open} onOpenChange={changeOpen}>
      {editing ? (
        <DropdownMenu>
          <DropdownMenuTrigger ref={menuTrigger} render={<Button variant="ghost" size="icon" aria-label={`Actions for note: ${props.note.question}`} />}><Ellipsis className="size-4" /></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => changeOpen(true)}><Pencil className="size-4" />Edit Note</DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}><Trash2 className="size-4" />Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <DialogTrigger disabled={props.disabled} render={<Button disabled={props.disabled} title={props.disabled ? "Your Free note limit is reached. Upgrade to Pro to add more notes." : undefined} className="h-10 gap-2 px-4" />}><Plus className="size-4" />Add Note</DialogTrigger>
      )}
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg" showCloseButton={!pending} finalFocus={editing ? menuTrigger : undefined}>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Note" : "Add Note"}</DialogTitle>
          <DialogDescription>{editing ? "Update your question and answer." : "Save a question and answer to your knowledge base."}</DialogDescription>
        </DialogHeader>
        <form ref={formRef} onSubmit={submit} noValidate className="space-y-5" aria-busy={pending}>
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
          {limitReached && <Link href="/pricing" className="inline-flex text-sm font-medium underline underline-offset-4">View plans and upgrade to Pro</Link>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={() => changeOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : editing ? <Pencil className="size-4" /> : <Plus className="size-4" />}{pending ? (editing ? "Saving..." : "Creating...") : editing ? "Save changes" : "Create Note"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    {editing && <DeleteNoteDialog note={props.note} open={deleteOpen} onOpenChange={setDeleteOpen} triggerRef={menuTrigger} />}
    </>
  );
}
