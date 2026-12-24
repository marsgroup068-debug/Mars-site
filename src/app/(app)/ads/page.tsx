import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { removeStat, saveStat } from "@/actions/clients";
import { Act, Form, Modal, More } from "@/components/client";
import { CampaignForm } from "@/components/forms";
import { Empty, Head, Panel, Tabs, Tag, Who } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rows } from "@/lib/db";
import { clientList, team } from "@/lib/work";
import { CAMPAIGN, can, egp, GOAL, num, PLATFORM, showDate, today } from "@/lib/words";
export const metadata: Metadata = { title: "الإعلانات" };

export default async function Ads({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const u = await requireUser("ads"), old = (await searchParams).tab === "ended";
  const [people, clients, all, wallets] = await Promise.all([team(), clientList(u), rows(`select c.*, k.name client, m.name manager, m.color, coalesce(s.spend, 0) spend, coalesce(s.results, 0) results, coalesce(s.reach, 0) reach, s.days from campaigns c join clients k on k.id = c.client_id left join users m on m.id = c.manager_id
      left join lateral (select sum(spend) spend, sum(results) results, sum(reach) reach, json_agg(x order by on_date desc) days from campaign_stats x where campaign_id = c.id) s on true order by c.starts_on desc, c.id desc`),
    can(u, "finance") ? rows(`select k.id, k.name, coalesce((select sum(e.amount) from entries e join categories c on c.id = e.category_id where e.client_id = k.id and e.void_at is null and c.code = 'ads_in'), 0) got,
      coalesce((select sum(s.spend) from campaign_stats s join campaigns c on c.id = s.campaign_id where c.client_id = k.id), 0) spent from clients k order by k.name`) : []]);
  const list = all.filter((c) => (c.status === "ended") === old), funds = wallets.filter((w) => w.got);
  return <><Head title="الإعلانات" sub="سجّل أرقام كل حملة من مدير الإعلانات، والسيستم يحسب تكلفة النتيجة"><Modal title="حملة جديدة" label={<><Plus />حملة جديدة</>} className="btn primary"><CampaignForm team={people} clients={clients} me={u.id} /></Modal></Head>
    <Tabs at={old ? "ended" : "now"} base="/ads" tabs={[["now", "الشغالة", all.filter((c) => c.status !== "ended").length], ["ended", "اللي خلصت"]]} />
    {!!funds.length && !old && <Panel title="ميزانيات العملاء"><div className="table flat"><table><thead><tr><th>العميل</th><th>استلمنا</th><th>اتصرف في الحملات</th><th>الباقي</th></tr></thead><tbody>{funds.map((w) => <tr key={w.id}><td>{w.name}</td><td data-l="استلمنا" className="n">{egp(w.got)}</td><td data-l="اتصرف" className="n">{egp(w.spent)}</td><td data-l="الباقي" className="n"><b data-tone={w.got < w.spent ? "red" : undefined}>{egp(w.got - w.spent)}</b></td></tr>)}</tbody></table></div></Panel>}
    {list.length ? <div className="campaigns">{list.map((c) => { const used = c.budget ? Math.round((c.spend / c.budget) * 100) : 0; return <Panel key={c.id}><header><div><h2>{c.name}</h2><p>{c.client}، {PLATFORM[c.platform]}، {GOAL[c.goal]}</p></div><Tag of={CAMPAIGN} k={c.status} /></header>
        <dl className="nums"><div><dt>الصرف</dt><dd>{egp(c.spend)}</dd></div><div><dt>النتايج</dt><dd>{num(c.results)}</dd></div><div><dt>تكلفة النتيجة</dt><dd>{c.results ? egp(c.spend / c.results) : "-"}</dd></div><div><dt>الوصول</dt><dd>{num(c.reach)}</dd></div></dl>
        {!!c.budget && <div className="meter" data-over={used > 100 || undefined}><i style={{ width: `${Math.min(used, 100)}%` }} /><span>{num(used)}% من {egp(c.budget)}</span></div>}
        <p className="hint">{showDate(c.starts_on)}{c.ends_on && ` لـ ${showDate(c.ends_on)}`} <Who name={c.manager} color={c.color} /></p>{c.notes && <p className="pre">{c.notes}</p>}
        {c.days && <More label="الأرقام يوم بيوم"><div className="table flat"><table><thead><tr><th>اليوم</th><th>الصرف</th><th>النتايج</th><th>الوصول</th><th><span className="sr">مسح</span></th></tr></thead><tbody>{c.days.map((d: { id: number; on_date: string; spend: number; results: number; reach: number }) => <tr key={d.id}><td>{showDate(d.on_date)}</td><td data-l="الصرف" className="n">{egp(d.spend)}</td><td data-l="النتايج" className="n">{num(d.results)}</td><td data-l="الوصول" className="n">{num(d.reach)}</td><td><Act action={removeStat} data={{ id: d.id }} className="btn small quiet-danger" ask={`هتتمسح أرقام ${showDate(d.on_date)}.`}>امسح</Act></td></tr>)}</tbody></table></div></More>}
        <footer><Modal title="تعديل الحملة" label="تعديل" className="btn small"><CampaignForm c={c} team={people} clients={clients.some((k) => k.id === c.client_id) ? clients : [...clients, { id: c.client_id, name: c.client }]} me={u.id} /></Modal>
          <Modal title={`أرقام «${c.name}»`} label="سجّل أرقام" className="btn small primary"><Form action={saveStat} hidden={{ campaign_id: c.id }} submit="احفظ الأرقام"><p className="hint">أرقام يوم واحد. لو اليوم متسجل قبل كده، الأرقام الجديدة هتحل محله.</p><label>اليوم<input type="date" name="on_date" defaultValue={today()} max={today()} required /></label><div className="cols"><label>الصرف (ج.م)<input name="spend" inputMode="decimal" required /></label><label>النتايج ({GOAL[c.goal]})<input name="results" inputMode="numeric" /></label></div><label>الوصول<input name="reach" inputMode="numeric" /></label></Form></Modal></footer></Panel>; })}</div>
      : <Empty title={old ? "مفيش حملات خلصت" : "مفيش حملات شغالة"}><p>ضيف الحملة بميزانيتها، وبعدها سجّل الصرف والنتايج.</p></Empty>}</>;
}
