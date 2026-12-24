import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Modal } from "@/components/client";
import { ClientForm } from "@/components/forms";
import { Empty, Head, MonthLine, Tabs, Tag, Who } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rows } from "@/lib/db";
import { INVOICES, seesClient, team } from "@/lib/work";
import { can, CLIENT, daysBetween, egp, ltr, monthOf, num, today } from "@/lib/words";
export const metadata: Metadata = { title: "العملاء" };

export default async function Clients({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const u = await requireUser(), old = (await searchParams).tab === "ended", money = can(u, "finance");
  const [people, all] = await Promise.all([team(), rows(`select k.*, m.name manager, m.color, (select json_agg(json_build_object('id', c.id, 'title', c.title, 'format', c.format, 'stage', c.stage) order by c.id) from content c where c.client_id = k.id and c.month = $1) items,
    (select coalesce(sum(rest), 0) from (${INVOICES}) x where x.client_id = k.id and state in ('open','part','late')) owes from clients k left join users m on m.id = k.manager_id where ${seesClient(u)} order by k.status = 'paused', k.name`, [monthOf(today())])]);
  const list = all.filter((k) => (k.status === "ended") === old), ended = all.filter((k) => k.status === "ended").length;
  return <><Head title="العملاء" sub={money && all.length ? `إجمالي الاشتراكات الشهرية ${egp(all.filter((k) => k.status === "active").reduce((n, k) => n + k.monthly_fee, 0))}` : undefined}>{can(u, "clients") && <Modal wide title="عميل جديد" label={<><Plus />عميل جديد</>} className="btn primary"><ClientForm team={people} u={u} /></Modal>}</Head>
    {!!ended && <Tabs at={old ? "ended" : "now"} base="/clients" tabs={[["now", "الحاليين", all.length - ended], ["ended", "السابقين", ended]]} />}
    {list.length ? <div className="table"><table><thead><tr><th>العميل</th><th>المسؤول</th><th>محتوى الشهر</th>{money && <><th>الاشتراك</th><th>عليه</th></>}<th>الحالة</th></tr></thead><tbody>{list.map((k) => { const left = k.ends_on && k.status !== "ended" ? daysBetween(today(), k.ends_on) : 99; return <tr key={k.id}>
        <td><Link href={`/clients/${k.id}`}>{k.name}</Link><small>{k.industry}</small></td><td data-l="المسؤول"><Who name={k.manager} color={k.color} /></td>
        <td data-l="محتوى الشهر">{k.items ? <span className="line-cell"><MonthLine items={k.items} /><small>{ltr(`${k.items.filter((c: { stage: string }) => c.stage === "published").length}/${k.items.length}`)}</small></span> : <small>لسه</small>}</td>
        {money && <><td data-l="الاشتراك" className="n">{k.monthly_fee ? egp(k.monthly_fee) : "-"}</td><td data-l="عليه" className="n">{k.owes ? <b>{egp(k.owes)}</b> : "-"}</td></>}
        <td data-l="الحالة">{left <= 30 ? <span className="tag" data-tone="red">{left < 0 ? "العقد خلص" : "العقد قرب يخلص"}</span> : <Tag of={CLIENT} k={k.status} />}</td></tr>; })}</tbody></table></div>
      : <Empty title={old ? "مفيش عملاء سابقين" : "لسه مفيش عملاء"}>{!old && <p>ضيف العميل، وبعدها حدد خدماته في العقد ومين مسؤول عن كل خدمة.</p>}</Empty>}</>;
}
