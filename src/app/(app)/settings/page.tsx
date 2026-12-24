import type { Metadata } from "next";
import Link from "next/link";
import { saveCompany } from "@/actions/people";
import { Form } from "@/components/client";
import { Head, Panel, Tabs } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one, rows } from "@/lib/db";
import { showStamp } from "@/lib/words";
export const metadata: Metadata = { title: "الإعدادات" };
export default async function Settings({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireUser("owner");
  const log = (await searchParams).tab === "log", [c, list] = await Promise.all([one("select * from company"), log ? rows("select * from activity order by id desc limit 200") : []]);
  return <><Head title="الإعدادات" /><Tabs at={log ? "log" : "company"} base="/settings" tabs={[["company", "الشركة"], ["log", "سجل الحركات"]]} />
    {log ? <Panel title="مين عمل إيه">{<ul className="log">{list.map((a) => <li key={a.id}><time>{showStamp(a.created_at)}</time><span><b>{a.author}</b> {a.href ? <Link href={a.href}>{a.what}</Link> : a.what}</span></li>)}</ul>}</Panel>
      : <div className="split"><Panel title="بيانات الشركة على الفواتير"><Form key={c!.name} action={saveCompany} submit="احفظ"><div className="cols"><label>اسم الشركة<input name="name" defaultValue={c!.name} required /></label><label>التليفون<input name="phone" dir="ltr" defaultValue={c!.phone} /></label></div><label>العنوان<input name="address" defaultValue={c!.address} maxLength={300} /></label><div className="cols"><label>الرقم الضريبي<input name="tax_no" defaultValue={c!.tax_no} /></label><label>الفاتورة تتدفع خلال (يوم)<input name="due_days" type="number" min={0} max={90} defaultValue={c!.due_days} required /></label></div>
          <label>طرق الدفع <i>(بتظهر للعميل على الفاتورة)</i><textarea name="pay_to" rows={3} maxLength={1000} defaultValue={c!.pay_to} placeholder="إنستاباي، رقم الحساب البنكي" /></label><label>سطر آخر الفاتورة<textarea name="invoice_note" rows={2} maxLength={1000} defaultValue={c!.invoice_note} /></label></Form></Panel>
        <Panel title="نسخة احتياطية"><p>ملف فيه كل بيانات الشركة: العملاء والشغل والحسابات. نزّله كل فترة واحفظه عندك.</p><p className="hint">الملف فيه المرتبات والحسابات، فماتبعتوش لحد. كلمات السر مش فيه.</p><a className="btn" href="/api/backup" download>نزّل النسخة</a></Panel></div>}</>;
}
