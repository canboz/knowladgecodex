"use client";

import { RouteError } from "@/components/shared/route-error";
import "./globals.css";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return <html lang="en"><body><title>Something went wrong | Knowledge Base</title><RouteError retry={retry} /></body></html>;
}
