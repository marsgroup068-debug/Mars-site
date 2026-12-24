import { MapPin, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { setShoot } from "@/actions/work";
import { Act, Modal } from "@/components/client";
import { ShootForm } from "@/components/forms";
import { Due, Empty, Head, Panel, Tabs, Tag, Who } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rows } from "@/lib/db";
import { clientList, seesShoot, team } from "@/lib/work";
import { SHOOT, showDay, showTime } from "@/lib/words";
export const metadata: Metadata = { title: "التصوير" };

export default async function Shoots({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const u = await requireUser(), old = (await searchParams).tab === "old";
  const [people, clients, list] = await Promise.all([team(), clientList(u), rows(`select s.*, k.name client, (select json_agg(json_build_object('id', c.id, 'title', c.title) order by c.id) from content c where c.shoot_id = s.id) reels
    from shoots s join clients k on k.id = s.client_id where ${seesShoot(u)} and (s.status = 'planned') <> $1 order by case when $1 then s.on_date end desc nulls last, s.on_date nulls first, s.at_time limit 100`, [old])]);
  return <><Head title="التصوير"><Modal title="تصوير جديد" label={<><Plus />تصوير جديد</>} className="btn primary"><ShootForm team={people} clients={clients} /></Modal></Head>
    <Tabs at={old ? "old" : "next"} base="/shoots" tabs={[["next", "الجاي"], ["old", "اللي فات"]]} />
    {list.length ? <div className="shoots">{list.map((s) => <Panel key={s.id}><header><div><h2>{s.title}</h2><p>{s.client}</p></div>{s.on_date ? s.status === "planned" ? <Due on={s.on_date} /> : <Tag of={SHOOT} k={s.status} /> : <span className="tag" data-tone="amber">محتاج ميعاد</span>}</header>
        {s.on_date && <p><b>{showDay(s.on_date)}</b>{s.at_time && ` الساعة ${showTime(s.at_time)}`}</p>}{s.location && <p className="place"><MapPin aria-hidden />{s.location}</p>}
        {!!s.crew.length && <p className="crew">{people.filter((p) => s.crew.includes(p.id)).map((p) => <Who key={p.id} name={p.name} color={p.color} />)}</p>}
        {s.notes && <p className="pre">{s.notes}</p>}{s.reels && <p className="hint">هيتصور فيه: {s.reels.map((r: { id: number; title: string }, i: number) => <span key={r.id}>{!!i && "، "}<Link href={`/content/${r.id}`}>{r.title}</Link></span>)}</p>}
        <footer><Modal title="تعديل التصوير" label="تعديل" className="btn small"><ShootForm s={s} team={people} clients={clients} /></Modal>
          {s.status === "planned" ? <><Act action={setShoot} data={{ id: s.id, status: "cancelled" }} className="btn small" ask={`هيتلغى تصوير «${s.title}». تقدر ترجعه بعدين من «اللي فات».`}>الغيه</Act>{s.on_date && <Act action={setShoot} data={{ id: s.id, status: "done" }} className="btn small primary">اتصور</Act>}</> : <Act action={setShoot} data={{ id: s.id, status: "planned" }} className="btn small">رجّعه للجاي</Act>}</footer></Panel>)}</div>
      : <Empty title={old ? "مفيش تصوير فات" : "مفيش تصوير متحدد"}><p>جلسات التصوير اللي في عقود العملاء بتتضاف لوحدها مع تجهيز شغل الشهر.</p></Empty>}</>;
}
