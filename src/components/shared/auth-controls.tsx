"use client";

import { SignInButton, SignUpButton, UserButton, useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function AuthControls() {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return (
      <div role="status" aria-label="Loading account controls">
        <Skeleton className="size-8 rounded-full" />
      </div>
    );
  }

  if (isSignedIn) {
    return <UserButton />;
  }

  return (
    <>
      <SignInButton mode="redirect">
        <Button variant="ghost">Sign in</Button>
      </SignInButton>
      <SignUpButton mode="redirect">
        <Button>Sign up</Button>
      </SignUpButton>
    </>
  );
}
