import { BookOpen, FolderOpen, Sprout } from "lucide-react";
import { CreateKnowledgeBaseDialog } from "@/components/dashboard/create-knowledge-base-dialog";

export function KnowledgeBaseEmptyState() {
  return (
    <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-dashed border-[#dcd9ce] bg-[#f8f7f2] px-5 py-12 text-center sm:min-h-96">
      <div aria-hidden="true" className="relative mb-7 flex size-20 items-center justify-center">
        <span className="absolute inset-0 rotate-[-12deg] rounded-2xl border border-[#e4dfd1] bg-[#eeece2]" />
        <span className="relative flex size-16 rotate-6 items-center justify-center rounded-xl border border-[#e4dfd1] bg-[#fffef9] shadow-sm"><FolderOpen className="size-7 text-[#a3a98d]" /></span>
        <span className="absolute -right-2 -top-1 rounded-full border-4 border-[#f8f7f2] bg-[#e5ead9] p-1.5"><Sprout className="size-4 text-[#7b8865]" /></span>
      </div>
      <h3 className="text-xl font-medium tracking-tight">Big ideas start with a little space.</h3>
      <p className="mb-6 mt-3 max-w-sm text-sm leading-6 text-stone-500">Your knowledge bases will live here. A home for the notes, discoveries, and ideas you want to keep.</p>
      <CreateKnowledgeBaseDialog label="Create your first knowledge base" />
      <div className="mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[10px] text-stone-400"><span className="flex items-center gap-1.5"><BookOpen className="size-3" />Keep ideas together</span><span className="flex items-center gap-1.5"><Sprout className="size-3" />Learn at your own pace</span></div>
    </div>
  );
}
