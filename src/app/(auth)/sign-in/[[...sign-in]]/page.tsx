import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Sign in | Knowledge Base" };

export default function SignInPage() {
  return (
    <main id="workspace-content" className="flex flex-1 items-center justify-center px-6 py-16">
      <Suspense fallback={<div role="status" aria-label="Loading secure account form" className="w-full max-w-sm"><Skeleton className="h-96 w-full" /></div>}>
        <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" />
      </Suspense>
    </main>
  );
}
