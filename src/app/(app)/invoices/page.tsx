import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { monthInvoices, saveInvoice } from "@/actions/money";
import { Act, Filter, Form, Lines, Modal } from "@/components/client";
import { Due, Empty, Head, People, Stat, Tag } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one, rows } from "@/lib/db";
import { INVOICES } from "@/lib/work";
import { addDays, egp, INVOICE, ltr, monthOf, showDate, showMonth, today } from "@/lib/words";
export const metadata: Metadata = { title: "الفواتير" };

export default async function Invoices({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireUser("finance");
  const s = await searchParams, state = Object.hasOwn(INVOICE, s.state ?? "") ? s.state : "", client = Number(s.client) || null, month = monthOf(today());
  const [all, clients, co] = await Promise.all([rows(`select * from (${INVOICES}) x order by id desc limit 1000`), rows<{ id: number; name: string }>("select id, name from clients order by status = 'ended', name"), one("select * from company")]);
  const live = all.filter((i) => i.state !== "void"), sum = (f: (i: (typeof all)[number]) => boolean, k = "rest") => live.filter(f).reduce((n, i) => n + i[k], 0), list = all.filter((i) => (!state || i.state === state) && (!client || i.client_id === client));
  return <><Head title="الفواتير"><Act action={monthInvoices} data={{ month: month.slice(0, 7) }}>اعمل فواتير {showMonth(month)}</Act>
      <Modal wide title="فاتورة جديدة" label={<><Plus />فاتورة جديدة</>} className="btn primary"><Form action={saveInvoice} submit="اعمل الفاتورة"><label>العميل<select name="client_id" required><People team={clients} empty="اختار" /></select></label><div className="cols"><label>التاريخ<input type="date" name="issue_on" defaultValue={today()} required /></label><label>الاستحقاق<input type="date" name="due_on" defaultValue={addDays(today(), co!.due_days)} required /></label></div><Lines /><label>ملاحظات تظهر للعميل<textarea name="notes" rows={2} maxLength={1000} /></label></Form></Modal></Head>
    <div className="stats"><Stat label="لينا عند العملاء" value={egp(sum(() => true))} /><Stat label="منها فات ميعاده" value={egp(sum((i) => i.state === "late"))} tone={sum((i) => i.state === "late") ? "red" : undefined} /><Stat label={`فواتير ${showMonth(month)}`} value={egp(sum((i) => monthOf(i.issue_on) === month, "total"))} /></div>
    <div className="filters"><Filter name="state" label="الحالة" value={state} options={[["", "كل الحالات"], ...Object.entries(INVOICE).map(([k, v]) => [k, v[0]] as [string, string])]} /><Filter name="client" label="العميل" value={String(client ?? "")} options={[["", "كل العملاء"], ...clients.map((c) => [c.id, c.name] as [number, string])]} /></div>
    {list.length ? <div className="table"><table><thead><tr><th>الفاتورة</th><th>العميل</th><th>التاريخ</th><th>الاستحقاق</th><th>الإجمالي</th><th>المتبقي</th><th>الحالة</th></tr></thead><tbody>{list.map((i) => <tr key={i.id} data-void={i.void_at ? "" : undefined}><td><Link href={`/invoices/${i.id}`}>{ltr(i.number)}</Link></td><td data-l="العميل">{i.client}</td><td data-l="التاريخ">{showDate(i.issue_on)}</td><td data-l="الاستحقاق"><Due on={i.due_on} done={["paid", "void"].includes(i.state)} /></td><td data-l="الإجمالي" className="n">{egp(i.total)}</td><td data-l="المتبقي" className="n">{i.state === "void" ? "-" : egp(i.rest)}</td><td data-l="الحالة"><Tag of={INVOICE} k={i.state} /></td></tr>)}</tbody></table></div>
      : <Empty title={state || client ? "مفيش فواتير بالاختيارات دي" : "مفيش فواتير لسه"}><p>«اعمل فواتير الشهر» بيعمل فاتورة اشتراك لكل عميل ليه اشتراك شهري، ومش بيكرر اللي اتعمل.</p></Empty>}</>;
}
