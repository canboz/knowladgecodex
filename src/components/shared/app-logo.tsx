import Link from "next/link";
import { BookOpen } from "lucide-react";

export function AppLogo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} aria-label="Knowledge Base home" className="inline-flex shrink-0 items-center gap-2.5 text-lg font-semibold tracking-tight text-stone-900">
      <span className="flex size-9 items-center justify-center rounded-xl bg-[#e86435] text-white">
        <BookOpen className="size-5" />
      </span>
      <span>knowledge<span className="font-normal text-stone-500">base</span></span>
    </Link>
  );
}
