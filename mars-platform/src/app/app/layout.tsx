import type { ReactNode } from "react";
import { Shell } from "@/components/ui";
import { requireClient } from "@/lib/session";

export default async function Layout({ children }: { children: ReactNode }) {
  await requireClient();
  return <Shell links={[["/app", "الرئيسية"], ["/app/interview", "ملف النشاط"], ["/app/plan", "الخطة"], ["/app/content", "المحتوى"], ["/app/shoots", "التصوير"], ["/app/accounts", "الحسابات"], ["/app/settings", "الإعدادات"]]}>{children}</Shell>;
}
