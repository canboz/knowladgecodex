import type { Metadata } from "next";
import Link from "next/link";
import { FolderSearch } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found | Knowledge Base" };

export default function NotFound() {
  return (
    <main id="workspace-content" className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
      <FolderSearch aria-hidden="true" className="mb-5 size-10 text-primary" />
      <p className="mb-3 text-xs font-semibold tracking-widest text-muted-foreground">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-4 text-sm leading-7 text-muted-foreground">This page is unavailable or you don&apos;t have permission to view it.</p>
      <Link href="/" className={buttonVariants({ className: "mt-7" })}>Return home</Link>
    </main>
  );
}
