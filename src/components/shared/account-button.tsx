"use client";

import { UserButton, useClerk } from "@clerk/nextjs";
import { LogOut } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

export function AccountButton() {
  const { signOut } = useClerk();
  const signingOut = useRef(false);

  async function handleSignOut() {
    if (signingOut.current) return;
    signingOut.current = true;

    try {
      await signOut(() => window.location.replace("/sign-in"), { redirectUrl: "/sign-in" });
    } catch {
      signingOut.current = false;
      toast.error("Could not sign out. Please try again.");
    }
  }

  return (
    <UserButton
      appearance={{
        elements: {
          avatarBox: "size-9",
          // Keep our explicit sign-out callback instead of the default redirect.
          userButtonPopoverActionButton__signOut: { display: "none" },
        },
      }}
    >
      <UserButton.MenuItems>
        <UserButton.Action label="manageAccount" />
        <UserButton.Action label="Sign out of Knowledge Base" labelIcon={<LogOut className="size-4" />} onClick={handleSignOut} />
      </UserButton.MenuItems>
    </UserButton>
  );
}
