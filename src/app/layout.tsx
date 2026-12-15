import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { shadcn } from "@clerk/ui/themes";
import { Suspense } from "react";
import { AuthControls } from "@/components/shared/auth-controls";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Knowledge Base",
  description: "Your home for knowledge, notes, and documentation.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ClerkProvider appearance={{ theme: shadcn }}>
          <TooltipProvider>
            <header className="flex h-16 shrink-0 items-center justify-end gap-3 border-b px-6">
              <Suspense fallback={<span className="sr-only">Loading account controls</span>}>
                <AuthControls />
              </Suspense>
            </header>
            {children}
          </TooltipProvider>
          <Toaster />
        </ClerkProvider>
      </body>
    </html>
  );
}

