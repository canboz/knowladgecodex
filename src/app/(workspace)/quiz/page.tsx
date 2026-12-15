import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/shared/page-placeholder";

export const metadata: Metadata = { title: "Quiz | Knowledge Base" };

export default function QuizPage() {
  return <PagePlaceholder title="Quiz" description="Quizzes are coming soon." />;
}
