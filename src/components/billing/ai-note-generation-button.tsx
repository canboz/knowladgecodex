import Link from "next/link";
import { LockKeyhole, Sparkles } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

// No generation endpoint exists yet. Permissions come from verified server-side Clerk claims.
export function AiNoteGenerationButton({ hasAccess }: { hasAccess: boolean }) {
  return (
    <div className="space-y-2">
      {hasAccess ? (
        <Button disabled variant="outline" className="h-10 gap-2 px-4"><Sparkles className="size-4" />Generate Notes with AI</Button>
      ) : (
        <Link href="/pricing" className={buttonVariants({ variant: "outline", className: "h-10 gap-2 px-4" })} aria-label="Generate Notes with AI: upgrade to Pro"><Sparkles className="size-4" />Generate Notes with AI<LockKeyhole className="size-3.5" /></Link>
      )}
      <p className="text-xs text-stone-500">{hasAccess ? "AI note generation is coming soon." : "Upgrade to Pro for AI note generation when it becomes available."}</p>
    </div>
  );
}
