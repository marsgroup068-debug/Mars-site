import type { ReactNode } from "react";
import { Shell } from "@/components/ui";
import type { NavLink } from "@/components/nav";
import { requireTeam } from "@/lib/session";
import { newLeads } from "@/lib/site";
import { can } from "@/lib/team";

export default async function Layout({ children }: { children: ReactNode }) {
  const me = await requireTeam(), owner = me.role === "admin";
  const waiting = can(me, "leads") ? await newLeads() : 0, name = owner ? "الموقع" : "طلبات الموقع";
  const links: (NavLink | false)[] = [
    { href: "/studio", label: "العملاء", icon: "home", under: ["/studio/clients"] },
    can(me, "leads") && { href: "/studio/site", label: waiting ? `${name} (${waiting})` : name, icon: "site" },
    owner && { href: "/studio/packages", label: "الباقات", icon: "price" },
    can(me, "library") && { href: "/studio/library", label: "القوالب", icon: "library" },
    owner && { href: "/studio/team", label: "الفريق", icon: "team" },
    owner ? { href: "/studio/settings", label: "طريقة الشغل", icon: "settings" } : { href: "/studio/account", label: "حسابي", icon: "account" }];
  return <Shell links={links.filter((l) => l !== false)}>{children}</Shell>;
}
