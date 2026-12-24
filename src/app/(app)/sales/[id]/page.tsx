import { MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { convertLead, setLead } from "@/actions/clients";
import { Act, Form, Modal, Pick } from "@/components/client";
import { LeadForm } from "@/components/forms";
import { Comments, Due, Head, Panel, Who } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { comments, team } from "@/lib/work";
import { can, egp, LEAD, showStamp, whatsapp } from "@/lib/words";
export const metadata: Metadata = { title: "عميل محتمل" };

export default async function Lead({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser("sales"), id = Number((await params).id) || 0, l = await one("select l.*, o.name owner, o.color from leads l left join users o on o.id = l.owner_id where l.id = $1", [id]);
  if (!l) notFound();
  const [people, talk] = await Promise.all([team(), comments("lead", id)]);
  return <><Head back={["/sales", "المبيعات"]} title={l.business || l.name} sub={l.business ? l.name : undefined}>{l.phone && <a className="btn" href={whatsapp(l.phone)} target="_blank" rel="noreferrer"><MessageCircle />واتساب</a>}<Modal title="تعديل" label="تعديل"><LeadForm l={l} team={people} me={u.id} /></Modal>
      {!l.client_id && l.stage !== "lost" && <Modal title="ليه ماكملش؟" label="ماكملش"><Form action={setLead} hidden={{ id, stage: "lost" }} submit="سجّل"><label>السبب <i>(بيفيد في المرات الجاية)</i><input name="reason" maxLength={500} placeholder="السعر، اختار حد تاني، مش وقته" autoFocus /></label></Form></Modal>}
      {l.client_id ? <Link className="btn primary" href={`/clients/${l.client_id}`}>افتح ملف العميل</Link> : can(u, "clients") && <Act action={convertLead} data={{ id }} className="btn primary">اتعاقدنا، حوّله لعميل</Act>}</Head>
    <div className="split"><div>{l.wants && <Panel title="محتاج إيه"><p className="pre">{l.wants}</p></Panel>}<Comments about="lead" id={id} list={talk} /></div>
      <Panel className="facts"><dl><div><dt>المرحلة</dt><dd><Pick action={setLead} data={{ id }} name="stage" label="المرحلة" value={l.stage} options={Object.entries(LEAD).map(([k, v]) => [k, v[0]])} /></dd></div>{l.lost_reason && <div><dt>السبب</dt><dd>{l.lost_reason}</dd></div>}<div><dt>المتابعة الجاية</dt><dd>{l.next_on ? <Due on={l.next_on} done={["won", "lost"].includes(l.stage)} /> : "مش متحددة"}</dd></div><div><dt>بيتابعه</dt><dd><Who name={l.owner} color={l.color} /></dd></div>
        <div><dt>القيمة</dt><dd>{l.value ? `${egp(l.value)} شهريًا` : "-"}</dd></div>{l.phone && <div><dt>الموبايل</dt><dd><a href={`tel:${l.phone}`} dir="ltr">{l.phone}</a></dd></div>}{l.source && <div><dt>جه منين</dt><dd>{l.source}</dd></div>}<div><dt>اتضاف</dt><dd>{showStamp(l.created_at)}</dd></div></dl></Panel></div></>;
}
