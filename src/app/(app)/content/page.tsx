import { Camera, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { moveDate, planMonth, setStage } from "@/actions/work";
import { Act, Board, Filter, Modal, MonthGrid } from "@/components/client";
import { ContentForm } from "@/components/forms";
import { Due, Empty, Head, MonthNav, Tag, Who } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rows } from "@/lib/db";
import { clientList, seesContent, seesShoot, team, TURN } from "@/lib/work";
import { addDays, can, FORMAT, monthEnd, monthOf, pickMonth, showDay, showMonth, STAGE, STAGES, today } from "@/lib/words";
export const metadata: Metadata = { title: "المحتوى" };

export default async function Content({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const u = await requireUser(), s = await searchParams, month = pickMonth(s.month), end = monthEnd(month), view = s.view === "board" ? "board" : "calendar", client = Number(s.client) || null, who = s.who === "me" ? u.id : null, stage = STAGES.includes(s.stage) ? s.stage : null;
  const first = addDays(month, -((new Date(month).getUTCDay() + 1) % 7)), last = addDays(end, 6 - ((new Date(end).getUTCDay() + 1) % 7));
  const [people, clients, list, shoots] = await Promise.all([team(), clientList(u),
    rows(`select c.*, k.name client, t.name turn, t.color from content c join clients k on k.id = c.client_id left join users t on t.id = ${TURN} where ${seesContent(u)} and ($1::int is null or c.client_id = $1) and ($2::int is null or t.id = $2) and ($3::text is null or c.stage = $3)
      and (c.publish_on between $4 and $5 or (c.month = $6 and ($7 or c.publish_on is null)) or ($3::text is not null and c.stage <> 'published')) order by c.publish_on nulls last, c.publish_at nulls last, c.id`, [client, who, stage, view === "board" ? month : first, view === "board" ? end : last, month, view === "board"]),
    view === "calendar" && !stage ? rows(`select s.*, k.name client from shoots s join clients k on k.id = s.client_id where s.status <> 'cancelled' and ${seesShoot(u)} and ($1::int is null or s.client_id = $1) and ($4::int is null or $4 = any(s.crew)) and s.on_date between $2 and $3 order by at_time`, [client, first, last, who]) : []]);
  const q = (over: Record<string, string>) => `/content?${new URLSearchParams(Object.entries({ ...s, ...over }).filter(([, v]) => v))}`, base = q({ month: "" });
  const days = Array.from({ length: Math.round((Date.parse(last) - Date.parse(first)) / 864e5) + 1 }, (_, i) => { const day = addDays(first, i); return { day, label: showDay(day), n: Number(day.slice(8)), out: day < month || day > end }; });
  const none = list.filter((c) => !c.publish_on);
  return <><Head title="المحتوى">
      {can(u, "clients") && end >= today() && <Act action={planMonth} data={{ month: month.slice(0, 7), client_id: client }}>جهز شغل {showMonth(month)}</Act>}
      <Modal wide title="محتوى جديد" label={<><Plus />محتوى جديد</>} className="btn primary"><ContentForm team={people} clients={clients} c={{ client_id: client, publish_on: month === monthOf(today()) ? today() : month }} /></Modal></Head>
    <div className="filters"><MonthNav month={month} base={base} /><nav className="seg" aria-label="طريقة العرض"><Link href={q({ view: "" })} aria-current={view === "calendar" ? "page" : undefined}>تقويم</Link><Link href={q({ view: "board" })} aria-current={view === "board" ? "page" : undefined}>مراحل</Link></nav>
      <Filter name="client" label="العميل" value={String(client ?? "")} options={[["", "كل العملاء"], ...clients.map((c) => [c.id, c.name] as [number, string])]} /><Filter name="who" label="الدور على" value={who ? "me" : ""} options={[["", "الدور على أي حد"], ["me", "الدور عليّ"]]} />
      <Filter name="stage" label="المرحلة" value={stage ?? ""} options={[["", "كل المراحل"], ...STAGES.map((k) => [k, STAGE[k][0]] as [string, string])]} /></div>
    {!list.length && !shoots.length && <Empty title={client || who || stage ? "مفيش محتوى بالاختيارات دي" : `مفيش محتوى في ${showMonth(month)}`}><p>{can(u, "clients") ? "زرار «جهز شغل الشهر» بيقرا عقد كل عميل ويعمل الريلز والبوستات والتصوير موزعين على الأيام، وكل واحدة على المسؤول عنها." : "أول ما يتجهز شغل الشهر هيظهر هنا."}</p></Empty>}
    {view === "board" ? !!list.length && <Board field="stage" action={setStage} cols={STAGES.map((k) => [k, STAGE[k][0], STAGE[k][1]])} cards={list.map((c) => ({ id: c.id, col: c.stage, node: <Link href={`/content/${c.id}`}><b>{c.title}</b><small>{c.client}، {FORMAT[c.format]}</small><span className="end">{c.turn ? <Who name={c.turn} color={c.color} /> : <span />}<Due on={c.publish_on} done={c.stage === "published"} /></span></Link> }))} />
      : <>{!!none.length && <div className="undated"><b>من غير ميعاد:</b>{none.map((c) => <Link key={c.id} href={`/content/${c.id}`}>{c.title} ({c.client})</Link>)}</div>}
        <MonthGrid today={today()} action={moveDate} days={days} cards={[...shoots.map((x) => ({ id: -x.id, col: x.on_date, node: <Link href="/shoots" className="piece" data-stage="film"><Camera aria-hidden /><b>{x.title}</b></Link> })),
          ...list.filter((c) => c.publish_on).map((c) => ({ id: c.id, col: c.publish_on, node: <Link href={`/content/${c.id}`} className="piece" data-stage={c.stage} title={`${c.title}، ${c.client}، ${STAGE[c.stage][0]}`}><small>{client ? FORMAT[c.format] : c.client}</small><b>{c.title}</b><Tag of={STAGE} k={c.stage} /></Link> }))]} /></>}
  </>;
}
