"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, LockKeyhole, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { generateNotesWithAi } from "@/actions/ai-notes";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function AiNoteGenerationButton({ hasAccess, knowledgeBaseId }: { hasAccess: boolean; knowledgeBaseId?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const submitting = useRef(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  function changeOpen(next: boolean) {
    if (submitting.current) return;
    setError(undefined);
    setOpen(next);
  }

  function generate() {
    if (submitting.current || !knowledgeBaseId) return;
    submitting.current = true;
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await generateNotesWithAi({ knowledgeBaseId });
        if (!result.success) {
          setError(result.message);
          toast.error(result.message);
          return;
        }
        setOpen(false);
        toast.success(`${result.count} notes generated and saved.`);
        router.refresh();
      } catch {
        const message = "We couldn't confirm generation. Refresh your notes before trying again.";
        setError(message);
        toast.error(message);
      } finally {
        submitting.current = false;
      }
    });
  }

  if (!hasAccess) return (
    <div className="space-y-2">
      <Link href="/pricing" className={buttonVariants({ variant: "outline", className: "h-10 gap-2 px-4" })} aria-label="Generate Notes with AI: upgrade to Pro"><Sparkles className="size-4" />Generate Notes with AI<LockKeyhole className="size-3.5" /></Link>
      <p className="text-xs text-slate-500">Upgrade to Pro for AI note generation.</p>
    </div>
  );

  if (!knowledgeBaseId) return (
    <div className="space-y-2">
      <Link href="#knowledge-bases" className={buttonVariants({ variant: "outline", className: "h-10 gap-2 px-4" })}><Sparkles className="size-4" />Generate Notes with AI</Link>
      <p className="text-xs text-slate-500">Open a knowledge base below to generate notes about its topic.</p>
    </div>
  );

  return (
    <div className="space-y-2">
      <Button disabled={pending} variant="outline" className="h-10 gap-2 px-4" onClick={() => changeOpen(true)}><Sparkles className="size-4" />Generate Notes with AI</Button>
      <p className="text-xs text-slate-500">Create 20 question-and-answer notes about this topic.</p>
      <Dialog open={open} onOpenChange={changeOpen}>
        <DialogContent initialFocus={cancelRef} showCloseButton={!pending} aria-busy={pending}>
          <DialogHeader>
            <DialogTitle>Generate 20 notes with AI?</DialogTitle>
            <DialogDescription>Use the title and description of this knowledge base to generate and save exactly 20 question-and-answer notes. Existing notes will be kept. Generation may take up to a minute. Please review AI-generated answers for accuracy.</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-slate-500">You can attempt generation once every two minutes.</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button ref={cancelRef} variant="outline" disabled={pending} onClick={() => changeOpen(false)}>Cancel</Button>
            <Button disabled={pending} onClick={generate}>
              {pending ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : <Sparkles className="size-4" />}
              <span role="status">{pending ? "Generating notes..." : "Generate 20 notes"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
