"use client";

import { SignInButton, SignUpButton, UserAvatar, useAuth, useClerk } from "@clerk/nextjs";
import { useState } from "react";
import { LogOut, Settings } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";

export function AuthControls() {
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut, openUserProfile } = useClerk();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    if (isSigningOut) return;

    setIsSigningOut(true);
    try {
      await signOut(
        () => window.location.replace("/sign-in"),
        { redirectUrl: "/sign-in" },
      );
    } catch {
      toast.error("Could not sign out. Please try again.");
      setIsSigningOut(false);
    }
  }

  if (!isLoaded) {
    return (
      <div role="status" aria-label="Loading account controls">
        <Skeleton className="size-8 rounded-full" />
      </div>
    );
  }

  if (isSignedIn) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Open account menu"
          disabled={isSigningOut}
          className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <UserAvatar />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem onClick={() => openUserProfile()}>
            <Settings /> Manage account
          </DropdownMenuItem>
          <DropdownMenuItem disabled={isSigningOut} onClick={handleSignOut}>
            <LogOut /> {isSigningOut ? "Signing out…" : "Sign out"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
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
