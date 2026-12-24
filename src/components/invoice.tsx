import type { Row } from "@/lib/db";
import { egp, INVOICE, ltr, num, showDate } from "@/lib/words";
import { Tag } from "./ui";
export function Invoice({ i, co }: { i: Row; co: Row }) {
  const sub = i.items.reduce((n: number, l: { qty: number; price: number }) => n + l.qty * l.price, 0), after = sub - i.discount;
  return <article className="invoice"><header><img src="/mars-dark.png" alt={co.name} width={564} height={146} /><div><h2>فاتورة {ltr(i.number)}</h2><Tag of={INVOICE} k={i.state} /></div></header>
    <div className="parties"><div><small>من</small><b>{co.name}</b>{co.address && <p>{co.address}</p>}{co.phone && <p dir="ltr">{co.phone}</p>}{co.tax_no && <p>رقم ضريبي {co.tax_no}</p>}</div><div><small>إلى</small><b>{i.client}</b>{i.phone && <p dir="ltr">{i.phone}</p>}</div><dl><div><dt>التاريخ</dt><dd>{showDate(i.issue_on)}</dd></div><div><dt>الاستحقاق</dt><dd>{showDate(i.due_on)}</dd></div></dl></div>
    <table><thead><tr><th>البند</th><th>العدد</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>{i.items.map((l: { title: string; qty: number; price: number }, n: number) => <tr key={n}><td>{l.title}</td><td>{num(l.qty)}</td><td>{egp(l.price)}</td><td>{egp(l.qty * l.price)}</td></tr>)}</tbody></table>
    <dl className="sums">{(i.discount > 0 || i.tax_rate > 0) && <div><dt>المجموع</dt><dd>{egp(sub)}</dd></div>}{i.discount > 0 && <div><dt>خصم</dt><dd>- {egp(i.discount)}</dd></div>}{i.tax_rate > 0 && <div><dt>ضريبة {num(i.tax_rate)}%</dt><dd>{egp(i.total - after)}</dd></div>}<div className="big"><dt>الإجمالي</dt><dd>{egp(i.total)}</dd></div>{i.paid > 0 && <><div><dt>مدفوع</dt><dd>{egp(i.paid)}</dd></div><div className="big"><dt>المتبقي</dt><dd>{egp(i.rest)}</dd></div></>}</dl>
    {i.notes && <p className="pre">{i.notes}</p>}{co.pay_to && i.rest > 0 && i.state !== "void" && <div className="pay-to"><b>طرق الدفع</b><p className="pre">{co.pay_to}</p></div>}{co.invoice_note && <p className="pre hint">{co.invoice_note}</p>}</article>;
}
