"use client";

import { useRef, useState, useTransition, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteNote } from "@/actions/notes";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Props = {
  note: { id: string; question?: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
};

export function DeleteNoteDialog({ note, open, onOpenChange, triggerRef }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const deleting = useRef(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  function changeOpen(next: boolean) {
    if (deleting.current) return;
    setError(undefined);
    onOpenChange(next);
  }

  function confirmDelete() {
    if (deleting.current) return;
    deleting.current = true;
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await deleteNote({ noteId: note.id });
        if (!result.success) {
          setError(result.message);
          toast.error(result.message);
          if (result.code === "UNAUTHENTICATED") router.replace("/sign-in");
          return;
        }
        deleting.current = false;
        changeOpen(false);
        toast.success("Note deleted.");
        // Revalidation returns the updated notes, empty state, and counts from the server.
      } catch {
        const message = "Something went wrong. Please try again.";
        setError(message);
        toast.error(message);
      } finally {
        deleting.current = false;
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent role="alertdialog" initialFocus={cancelRef} finalFocus={() => triggerRef.current ?? document.getElementById("notes-title")} showCloseButton={!pending} className="max-h-[90dvh] overflow-y-auto sm:max-w-md" aria-busy={pending}>
        <DialogHeader>
          <DialogTitle>Delete note?</DialogTitle>
          <DialogDescription>This will permanently delete the selected question and answer. This action cannot be undone.</DialogDescription>
        </DialogHeader>
        {note.question && <p className="max-h-36 overflow-y-auto whitespace-pre-wrap break-words text-sm text-slate-600">{note.question}</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button ref={cancelRef} type="button" variant="outline" disabled={pending} onClick={() => changeOpen(false)}>Cancel</Button>
          <Button type="button" variant="destructive" disabled={pending} onClick={confirmDelete}>
            {pending ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : <Trash2 className="size-4" />}
            {pending ? "Deleting..." : "Delete Note"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
