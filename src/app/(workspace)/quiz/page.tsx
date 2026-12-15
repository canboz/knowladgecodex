import type { Metadata } from "next";
import { AuthenticatedPagePlaceholder } from "@/components/shared/authenticated-page-placeholder";

export const metadata: Metadata = { title: "Quiz | Knowledge Base" };

export default function QuizPage() {
  return <AuthenticatedPagePlaceholder title="Quiz" description="Quizzes are coming soon." />;
}
