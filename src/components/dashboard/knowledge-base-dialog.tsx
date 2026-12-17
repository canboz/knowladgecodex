"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { createKnowledgeBase, updateKnowledgeBase } from "@/actions/knowledge-bases";
import { createKnowledgeBaseSchema, type KnowledgeBaseFieldErrors } from "@/schemas/knowledge-base";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { KnowledgeBaseSummary } from "@/types/knowledge-base";

type Props =
  | { mode: "create"; label?: string }
  | { mode: "edit"; knowledgeBase: Pick<KnowledgeBaseSummary, "id" | "title" | "description"> };

export function KnowledgeBaseDialog(props: Props) {
  const editing = props.mode === "edit";
  const initialTitle = editing ? props.knowledgeBase.title : "";
  const initialDescription = editing ? props.knowledgeBase.description ?? "" : "";
  const label = editing ? "Edit" : props.label ?? "Create Knowledge Base";
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [errors, setErrors] = useState<KnowledgeBaseFieldErrors>({});
  const [serverError, setServerError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const submitting = useRef(false);

  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (Object.keys(errors).length) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  function changeOpen(next: boolean) {
    if (submitting.current) return;
    setOpen(next);
    // Read the latest server props each time the dialog opens after a refresh.
    setTitle(initialTitle);
    setDescription(initialDescription);
    setErrors({});
    setServerError(undefined);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const parsed = createKnowledgeBaseSchema.safeParse({ title, description });
    setServerError(undefined);
    if (!parsed.success) {
      setErrors(parsed.error.flatten().fieldErrors);
      return;
    }
    setErrors({});
    submitting.current = true;
    startTransition(async () => {
      try {
        const result = editing
          ? await updateKnowledgeBase({ ...parsed.data, knowledgeBaseId: props.knowledgeBase.id })
          : await createKnowledgeBase(parsed.data);
        if (!result.success) {
          setErrors(result.fieldErrors ?? {});
          setServerError(result.message);
          toast.error(result.message);
          if (result.code === "UNAUTHENTICATED") router.replace("/sign-in");
          return;
        }
        submitting.current = false;
        changeOpen(false);
        toast.success(editing ? "Knowledge base updated." : "Knowledge base created. A new space for your ideas!");
        router.refresh();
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
      <DialogTrigger render={<Button variant={editing ? "outline" : "default"} className={editing ? "gap-1.5" : "h-10 gap-2 px-4"} aria-label={editing ? `Edit knowledge base: ${props.knowledgeBase.title}` : undefined} />}>
        {editing ? <Pencil className="size-3.5" /> : <Plus className="size-4" />}{label}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg" showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Knowledge Base" : "Create Knowledge Base"}</DialogTitle>
          <DialogDescription>{editing ? "Update the title and description of your knowledge base." : "Give your ideas a home. Start with a title and an optional description."}</DialogDescription>
        </DialogHeader>
        <form ref={formRef} onSubmit={submit} noValidate className="space-y-5" aria-busy={pending}>
          <div className="space-y-2">
            <Label htmlFor={`${id}-title`}>Title <span className="text-muted-foreground">(required)</span></Label>
            <Input id={`${id}-title`} name="title" value={title} onChange={event => setTitle(event.target.value)} placeholder="e.g. Things I’m learning" maxLength={255} required disabled={pending} aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? `${id}-title-error` : undefined} />
            {errors.title && <p id={`${id}-title-error`} role="alert" className="text-xs text-destructive">{errors.title[0]}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-description`}>Description <span className="text-muted-foreground">(optional)</span></Label>
            <Textarea id={`${id}-description`} name="description" value={description} onChange={event => setDescription(event.target.value)} placeholder="What would you like to collect here?" maxLength={10_000} rows={4} disabled={pending} aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? `${id}-description-error` : undefined} />
            {errors.description && <p id={`${id}-description-error`} role="alert" className="text-xs text-destructive">{errors.description[0]}</p>}
          </div>
          {serverError && <p role="alert" className="text-sm text-destructive">{serverError}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={() => changeOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : editing ? <Pencil className="size-4" /> : <Plus className="size-4" />}{pending ? (editing ? "Saving…" : "Creating…") : editing ? "Save changes" : "Create Knowledge Base"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
