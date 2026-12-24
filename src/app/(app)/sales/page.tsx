import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { setLead } from "@/actions/clients";
import { Board, Modal } from "@/components/client";
import { LeadForm } from "@/components/forms";
import { Due, Empty, Head, Who } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rows } from "@/lib/db";
import { team } from "@/lib/work";
import { egp, LEAD } from "@/lib/words";
export const metadata: Metadata = { title: "المبيعات" };

export default async function Sales() {
  const u = await requireUser("sales");
  const [people, list] = await Promise.all([team(), rows("select l.*, o.name owner, o.color from leads l left join users o on o.id = l.owner_id where stage not in ('won','lost') or stage_at > now() - interval '45 days' order by next_on nulls last, l.id desc")]);
  const open = list.filter((l) => !["won", "lost"].includes(l.stage)), won = list.filter((l) => l.stage === "won").length, lost = list.filter((l) => l.stage === "lost").length;
  return <><Head title="المبيعات" sub={list.length ? <>في الطريق {egp(open.reduce((n, l) => n + l.value, 0))} شهريًا{won + lost > 0 && `، ونسبة اللي اتعاقد آخر 45 يوم ${Math.round((won / (won + lost)) * 100)}%`}</> : undefined}><Modal title="عميل محتمل" label={<><Plus />عميل محتمل</>} className="btn primary"><LeadForm team={people} me={u.id} /></Modal></Head>
    {list.length ? <Board field="stage" action={setLead} cols={Object.entries(LEAD).map(([k, v]) => [k, v[0], v[1]])} cards={list.map((l) => ({ id: l.id, col: l.stage, node: <Link href={`/sales/${l.id}`}><b>{l.business || l.name}</b><small>{[l.business && l.name, l.source].filter(Boolean).join("، ")}</small>{!!l.value && <small>{egp(l.value)} شهريًا</small>}<span className="end"><Who name={l.owner} color={l.color} />{!["won", "lost"].includes(l.stage) && <Due on={l.next_on} />}</span></Link> }))} />
      : <Empty title="مفيش عملاء محتملين لسه"><p>أي حد سأل عن خدماتكم ضيفه هنا بميعاد متابعة، وهيظهر في الرئيسية لما ييجي ميعاده.</p></Empty>}</>;
}
