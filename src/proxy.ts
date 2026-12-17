import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware({
  // Local Windows clocks can drift slightly beyond Clerk's default five seconds.
  // Keep the allowance bounded and leave production verification at its default.
  ...(process.env.NODE_ENV === "development" ? { clockSkewInMs: 10_000 } : {}),
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
