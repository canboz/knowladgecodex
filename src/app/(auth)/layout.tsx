import { SiteHeader } from "@/components/shared/site-header";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <><SiteHeader />{children}</>;
}
