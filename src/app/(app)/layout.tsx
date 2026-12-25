import { BarChart3, Bell, Briefcase, CalendarDays, Camera, CheckSquare, Home, Layers, LogOut, Megaphone, Receipt, Settings, Target, UserCog, Users, Wallet, Banknote } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "@/actions/auth";
import { BottomNav, KeepFresh, type NavGroup, SearchBox, SideNav } from "@/components/client";
import { Who } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { can, today } from "@/lib/words";

export default async function Shell({ children }: { children: ReactNode }) {
  const u = await requireUser();
  const n = (await one<{ news: number; tasks: number; leads: number; late: number }>(`select (select count(*) from notices where user_id = $1 and read_at is null) news,
    (select count(*) from tasks where assignee_id = $1 and status <> 'done' and due_on <= $2) tasks,
    (select count(*) from leads where stage not in ('won','lost') and next_on <= $2 and (owner_id = $1 or $3)) leads,
    (select count(*) from invoices i where void_at is null and due_on < $2 and total > coalesce((select sum(amount) from entries where invoice_id = i.id and void_at is null), 0)) late`, [u.id, today(), u.role === "owner"]))!;
  const home = { href: "/", label: "الرئيسية", icon: <Home /> }, tasks = { href: "/tasks", label: "المهام", icon: <CheckSquare />, badge: n.tasks }, content = { href: "/content", label: "المحتوى", icon: <CalendarDays /> }, clients = { href: "/clients", label: "العملاء", icon: <Briefcase /> };
  const groups: NavGroup[] = [
    { title: "", links: [home] },
    { title: "الشغل", links: [tasks, content, { href: "/shoots", label: "التصوير", icon: <Camera /> }] },
    { title: "العملاء", links: [clients, ...(can(u, "ads") ? [{ href: "/ads", label: "الإعلانات", icon: <Megaphone /> }] : []), ...(can(u, "sales") ? [{ href: "/sales", label: "المبيعات", icon: <Target />, badge: n.leads }] : [])] },
    { title: "الفلوس", links: [...(can(u, "finance") ? [{ href: "/finance", label: "الحسابات", icon: <Wallet /> }, { href: "/invoices", label: "الفواتير", icon: <Receipt />, badge: n.late }] : []), ...(can(u, "hr") ? [{ href: "/payroll", label: "المرتبات", icon: <Banknote /> }] : []), ...(can(u, "finance") ? [{ href: "/reports", label: "التحليلات", icon: <BarChart3 /> }] : [])] },
    { title: "الشركة", links: u.role === "owner" ? [{ href: "/team", label: "الفريق", icon: <Users /> }, { href: "/services", label: "الخدمات", icon: <Layers /> }, { href: "/settings", label: "الإعدادات", icon: <Settings /> }] : [] },
  ].filter((g) => g.links.length);
  const me = <><Link className="me" href="/me"><Who name={u.name} color={u.color} /><UserCog /></Link><form action={logout}><button className="logout"><LogOut />خروج</button></form></>;
  return <div className="app"><KeepFresh />
    <aside className="side"><Link href="/" className="logo-link"><img src="/mars-light.png" alt="Mars Business Solutions" width={564} height={146} /></Link><SideNav groups={groups} /><div className="foot">{me}</div></aside>
    <div className="main"><div className="bar"><Link href="/" className="bar-logo"><img src="/mars-dark.png" alt="Mars" width={564} height={146} /></Link><SearchBox /><Link className="icon bell" href="/notices" aria-label={n.news ? `الإشعارات، ${n.news} جديد` : "الإشعارات"}><Bell />{!!n.news && <em>{n.news > 99 ? "99+" : n.news}</em>}</Link></div>
      <main className="page">{children}</main></div>
    <BottomNav links={[home, tasks, content, clients]} groups={groups} foot={<div className="foot">{me}</div>} /></div>;
}
