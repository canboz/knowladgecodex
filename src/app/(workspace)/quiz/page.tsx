import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { PagePlaceholder } from "@/components/shared/page-placeholder";

export const metadata: Metadata = { title: "Quiz | Knowledge Base" };

export default async function QuizPage() {
  await auth.protect({ unauthenticatedUrl: "/sign-in" });

  return <PagePlaceholder title="Quiz" description="Quizzes are coming soon." />;
}
