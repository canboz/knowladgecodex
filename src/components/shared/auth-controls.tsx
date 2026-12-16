"use client";

import { SignInButton, SignUpButton, useAuth } from "@clerk/nextjs";
import { AccountButton } from "@/components/shared/account-button";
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

  if (isSignedIn) return <AccountButton />;

  return (
    <>
      <SignInButton mode="redirect"><Button variant="ghost">Sign in</Button></SignInButton>
      <SignUpButton mode="redirect"><Button>Sign up</Button></SignUpButton>
    </>
  );
}
