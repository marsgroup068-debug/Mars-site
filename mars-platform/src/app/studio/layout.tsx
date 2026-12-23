import type { ReactNode } from "react";
import { Shell } from "@/components/ui";
import { requireAdmin } from "@/lib/session";

export default async function Layout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <Shell links={[["/studio", "العملاء"], ["/studio/packages", "الباقات والدفع"], ["/studio/library", "القوالب والموارد"], ["/studio/settings", "طريقة الشغل"]]}>{children}</Shell>;
}
