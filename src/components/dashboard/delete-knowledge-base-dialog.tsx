"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteKnowledgeBase } from "@/actions/knowledge-bases";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function DeleteKnowledgeBaseDialog({ knowledgeBase }: { knowledgeBase: { id: string; title: string } }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const deleting = useRef(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  function changeOpen(next: boolean) {
    if (deleting.current) return;
    setOpen(next);
    setError(undefined);
  }

  function confirmDelete() {
    if (deleting.current) return;
    deleting.current = true;
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await deleteKnowledgeBase({ knowledgeBaseId: knowledgeBase.id });
        if (!result.success) {
          setError(result.message);
          toast.error(result.message);
          if (result.code === "UNAUTHENTICATED") router.replace("/sign-in");
          return;
        }
        deleting.current = false;
        changeOpen(false);
        toast.success("Knowledge base and its associated notes deleted.");
        router.refresh();
        requestAnimationFrame(() => document.getElementById("knowledge-bases-title")?.focus());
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
      <DialogTrigger render={<Button variant="destructive" aria-label={`Delete knowledge base: ${knowledgeBase.title}`} />}>
        <Trash2 className="size-3.5" />Delete
      </DialogTrigger>
      <DialogContent role="alertdialog" aria-busy={pending} initialFocus={cancelRef} showCloseButton={!pending} className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete knowledge base?</DialogTitle>
          <DialogDescription className="break-words">
            Deleting “{knowledgeBase.title}” will permanently delete the knowledge base and all associated notes. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button ref={cancelRef} type="button" variant="outline" disabled={pending} onClick={() => changeOpen(false)}>Cancel</Button>
          <Button type="button" variant="destructive" disabled={pending} onClick={confirmDelete}>
            {pending ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : <Trash2 className="size-4" />}
            {pending ? "Deleting…" : "Delete knowledge base"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
