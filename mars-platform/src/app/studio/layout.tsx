import type { ReactNode } from "react";
import { Shell } from "@/components/ui";
import { requireAdmin } from "@/lib/session";
import { newLeads } from "@/lib/site";

export default async function Layout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const waiting = await newLeads();
  return <Shell links={[{ href: "/studio", label: "العملاء", icon: "home", under: ["/studio/clients"] }, { href: "/studio/site", label: waiting ? `الموقع (${waiting})` : "الموقع", icon: "site" },
    { href: "/studio/packages", label: "الباقات", icon: "price" },
    { href: "/studio/library", label: "القوالب", icon: "library" }, { href: "/studio/settings", label: "طريقة الشغل", icon: "settings" }]}>{children}</Shell>;
}
