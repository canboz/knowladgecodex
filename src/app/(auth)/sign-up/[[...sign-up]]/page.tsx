import type { Metadata } from "next";
import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Sign up | Knowledge Base" };

export default function SignUpPage() {
  return (
    <main id="workspace-content" className="flex flex-1 items-center justify-center px-6 py-16">
      <Suspense fallback={<div role="status" aria-label="Loading secure account form" className="w-full max-w-sm"><Skeleton className="h-96 w-full" /></div>}>
        <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" />
      </Suspense>
    </main>
  );
}
