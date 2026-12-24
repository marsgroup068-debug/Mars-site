import type { ReactNode } from "react";
import { Shell } from "@/components/ui";
import { requireClient } from "@/lib/session";

const ACCOUNT: [string, string][] = [["/app/interview", "ملف النشاط"], ["/app/brand", "الهوية والصور"], ["/app/accounts", "السوشيال ميديا"], ["/app/subscribe", "الاشتراك"], ["/app/settings", "الإعدادات"]];
export default async function Layout({ children }: { children: ReactNode }) {
  await requireClient();
  return <Shell tabs={ACCOUNT} links={[{ href: "/app", label: "الرئيسية", icon: "home" }, { href: "/app/plan", label: "الخطة", icon: "plan" }, { href: "/app/content", label: "البوستات", icon: "posts" },
    { href: "/app/scripts", label: "السكريبتات", icon: "scripts" }, { href: "/app/chat", label: "كلمنا", icon: "chat" },
    { href: "/app/interview", label: "حسابي", icon: "account", under: ACCOUNT.map(([href]) => href) }]}>{children}</Shell>;
}
