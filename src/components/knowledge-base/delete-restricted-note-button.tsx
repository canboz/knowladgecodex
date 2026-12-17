"use client";

import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeleteNoteDialog } from "./delete-note-dialog";

export function DeleteRestrictedNoteButton({ noteId }: { noteId: string }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button ref={triggerRef} variant="destructive" className="self-start" onClick={() => setOpen(true)}><Trash2 className="size-4" />Delete restricted note</Button>
      <DeleteNoteDialog note={{ id: noteId }} open={open} onOpenChange={setOpen} triggerRef={triggerRef} />
    </>
  );
}
