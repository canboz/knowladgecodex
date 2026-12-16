import { SiteHeader } from "@/components/shared/site-header";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return <><SiteHeader />{children}</>;
}
