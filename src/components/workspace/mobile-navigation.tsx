"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { WorkspaceNav } from "@/components/workspace/workspace-nav";

export function MobileNavigation() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="icon" aria-label="Open workspace navigation" className="lg:hidden" />}><Menu className="size-4" /></DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Your workspace</DialogTitle>
          <DialogDescription>Explore your knowledge, quizzes, and subscription plans.</DialogDescription>
        </DialogHeader>
        <WorkspaceNav onNavigate={() => setOpen(false)} />
        <Link href="/pricing" onClick={() => setOpen(false)} className="rounded-lg border px-3 py-2.5 text-sm">Plans & pricing</Link>
      </DialogContent>
    </Dialog>
  );
}
