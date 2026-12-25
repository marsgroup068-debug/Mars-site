import type { Metadata } from "next";
import { Filter, PrintButton } from "@/components/client";
import { Head, MonthNav, Tabs } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { pickRange, SPANS } from "@/lib/reports";
import { showDate, showMonth } from "@/lib/words";
import { Ads, Clients, Money, Overview, Sales, Work } from "./tabs";
export const metadata: Metadata = { title: "التحليلات" };

const TABS = { all: ["نظرة عامة", Overview], money: ["الفلوس", Money], clients: ["العملاء", Clients], work: ["الشغل والفريق", Work], ads: ["الإعلانات", Ads], sales: ["المبيعات", Sales] } as const;
export default async function Reports({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireUser("finance");
  const s = await searchParams, r = pickRange(s), tab = (Object.hasOwn(TABS, s.tab ?? "") ? s.tab : "all") as keyof typeof TABS, Body = TABS[tab][1], span = r.span > 1 ? `&span=${r.span}` : "";
  return <><Head title="التحليلات" sub={r.span > 1 ? `من ${showMonth(r.from)} لـ ${showMonth(r.month)}` : showMonth(r.month)}><PrintButton /></Head>
    <Tabs at={tab} base={`/reports?month=${r.month.slice(0, 7)}${span}`} tabs={Object.entries(TABS).map(([k, [l]]) => [k, l])} />
    <div className="filters"><MonthNav month={r.month} base={`/reports?tab=${tab}${span}`} /><Filter name="span" label="المدة" value={r.span > 1 ? String(r.span) : ""} options={SPANS} /></div>
    <p className="hint versus">المقارنة مع الفترة من {showDate(r.before)} لـ {showDate(r.beforeEnd)}.</p><Body r={r} /></>;
}
