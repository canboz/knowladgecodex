"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreditCard, FolderOpen, LayoutDashboard, Zap } from "lucide-react";

const navigation = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Knowledge bases", href: "/dashboard#knowledge-bases", icon: FolderOpen },
  { label: "Quizzes", href: "/quiz", icon: Zap },
  { label: "Billing", href: "/billing", icon: CreditCard },
];

export function WorkspaceNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Workspace navigation" className="space-y-1.5">
      {navigation.map(({ label, href, icon: Icon }) => {
        const isDetails = pathname.startsWith("/knowledge-base/") || pathname.startsWith("/knowledge-bases/");
        const active = href === "/dashboard#knowledge-bases" ? isDetails : pathname === href;
        return (
          <Link key={href} href={href} onClick={onNavigate} aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c35a34] ${active ? "bg-[#eee9df] font-medium text-[#9c482c]" : "text-stone-500 hover:bg-[#f0eee7] hover:text-stone-900"}`}>
            <Icon className="size-4" />{label}
          </Link>
        );
      })}
    </nav>
  );
}
