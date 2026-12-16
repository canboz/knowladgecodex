import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

type SummaryCardProps = {
  title: string;
  value: number;
  description: string;
  icon: LucideIcon;
  color: string;
};

export function SummaryCard({ title, value, description, icon: Icon, color }: SummaryCardProps) {
  return (
    <Card className="gap-0 rounded-xl border border-[#e5e2d8] bg-[#fffefb] p-5 ring-0">
      <div className="flex items-center justify-between gap-3"><p className="text-xs font-medium text-stone-500">{title}</p><span className={`flex size-9 items-center justify-center rounded-lg ${color}`}><Icon className="size-4" /></span></div>
      <p className="mb-2 mt-4 text-3xl font-medium tracking-tight">{value}</p>
      <p className="text-[11px] text-stone-400">{description}</p>
    </Card>
  );
}
