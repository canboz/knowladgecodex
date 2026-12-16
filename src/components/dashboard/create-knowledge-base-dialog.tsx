import { KnowledgeBaseDialog } from "@/components/dashboard/knowledge-base-dialog";

export function CreateKnowledgeBaseDialog({ label }: { label?: string }) {
  return <KnowledgeBaseDialog mode="create" label={label} />;
}
