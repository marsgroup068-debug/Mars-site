import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { payInvoice, voidInvoice } from "@/actions/money";
import { Act, Form, Modal, ShareLink } from "@/components/client";
import { Invoice } from "@/components/invoice";
import { Head, Panel, People } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one, rows } from "@/lib/db";
import { accounts, INVOICES } from "@/lib/work";
import { egp, ltr, showDate, today } from "@/lib/words";
export const metadata: Metadata = { title: "فاتورة" };

export default async function OneInvoice({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("finance");
  const id = Number((await params).id) || 0, [i, co, acc, paid] = await Promise.all([one(`select * from (${INVOICES}) x where id = $1`, [id]), one("select * from company"), accounts(), rows("select e.*, a.name account from entries e join accounts a on a.id = e.account_id where invoice_id = $1 and void_at is null order by on_date", [id])]);
  if (!i) notFound();
  return <><Head back={["/invoices", "الفواتير"]} title={`فاتورة ${ltr(i.number)}`} sub={<Link href={`/clients/${i.client_id}?tab=money`}>{i.client}</Link>}>
      {i.state !== "void" && !paid.length && <Act action={voidInvoice} data={{ id }} className="btn quiet-danger" ask={`هتتلغى فاتورة ${ltr(i.number)}، ورقمها مش هيتستخدم تاني.`}>الغي الفاتورة</Act>}<a className="btn" href={`/i/${i.token}`} target="_blank" rel="noreferrer">اطبع أو PDF</a>
      {i.rest > 0 && i.state !== "void" && <Modal title="تسجيل دفعة" label="سجّل دفعة" className="btn primary"><Form action={payInvoice} hidden={{ id }} submit="سجّل الدفعة"><div className="cols"><label>المبلغ<input name="amount" inputMode="decimal" defaultValue={i.rest} required /></label><label>التاريخ<input type="date" name="on_date" defaultValue={today()} max={today()} required /></label></div><label>دخل على<select name="account_id" required><People team={acc.filter((a) => a.active)} empty="اختار" /></select></label></Form></Modal>}</Head>
    <div className="split"><Invoice i={i} co={co!} /><div>{i.state !== "void" && <Panel title="ابعتها للعميل"><ShareLink path={`/i/${i.token}`} phone={i.phone} text={`أهلًا، دي فاتورة ${ltr(i.number)} من ${co!.name} بقيمة ${egp(i.total)}:`} /></Panel>}
      <Panel title="الدفعات">{paid.length ? <ul className="list">{paid.map((e) => <li key={e.id}><div><span><b>{egp(e.amount)}</b><small>{e.account}</small></span><time>{showDate(e.on_date)}</time></div></li>)}</ul> : <p className="hint">لسه مفيش دفعات.</p>}{!!paid.length && <p className="hint">عشان تلغي دفعة، افتح <Link href={`/finance?month=${paid[0].on_date.slice(0, 7)}&kind=in`}>دفتر الحركات</Link>.</p>}</Panel></div></div></>;
}
