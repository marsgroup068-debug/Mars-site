import type { Metadata } from "next";
import Link from "next/link";
import { KeepFresh } from "@/components/forms";
import { Empty, Tag } from "@/components/ui";
import { pieces, reelsCount } from "@/lib/count";
import { rows } from "@/lib/db";
import { requireTeam } from "@/lib/session";
import { newLeads } from "@/lib/site";
import { can, type Area } from "@/lib/team";
import { DRAWN } from "@/lib/workflow";

export const metadata: Metadata = { title: "الاستوديو" };
type Row = {
  id: string; status: string; payment: string | null; booking: number | null; requests: number; name: string; business: string | null; briefed: boolean; plan: string | null; months: number; month_end: boolean;
  drafts: number; changes: number; to_shoot: number; to_produce: number; to_publish: number; shoot_moves: number; shoots_due: number; grants: number; running: number; failed: number;
};
const n = (sql: string) => `(select count(*)::int from ${sql})`;

export default async function Studio() {
  const me = await requireTeam();
  const list = await rows<Row>(`
    select p.id, p.status, u.name,
      (select package_name from payments y where y.project_id = p.id and y.status = 'pending') as payment,
      (select reels from bookings y where y.project_id = p.id and y.status = 'pending') as booking,
      ${n("team_requests q where q.project_id = p.id and not q.done")} as requests, p.brief->>'business_name' as business, p.brief_completed_at is not null as briefed,
      (select status from strategies s where s.project_id = p.id order by version desc limit 1) as plan,
      (select coalesce(max(month), 0)::int from content_items c where c.project_id = p.id) as months,
      not exists (select 1 from content_items c where c.project_id = p.id and c.status in ('draft', 'client_review', 'changes_requested')) as month_end,
      ${n("content_items c where c.project_id = p.id and c.status = 'draft'")} as drafts,
      ${n("content_items c where c.project_id = p.id and c.status = 'changes_requested'")} as changes,
      ${n("content_items c where c.project_id = p.id and c.status = 'approved' and c.needs_shoot and c.shoot_id is null and c.asset_url = ''")} as to_shoot,
      ${n(`content_items c left join shoots h on h.id = c.shoot_id where c.project_id = p.id and c.status = 'approved' and c.asset_url = '' and not coalesce(${DRAWN}, false) and (h.status = 'done' or (not c.needs_shoot and p.shoots_per_month > 0))`)} as to_produce,
      ${n(`content_items c where c.project_id = p.id and c.status = 'approved' and c.scheduled_on <= (now() at time zone 'Africa/Cairo')::date and (c.asset_url <> '' or ${DRAWN})`)} as to_publish,
      ${n("shoots h where h.project_id = p.id and h.status = 'change_requested'")} as shoot_moves,
      ${n("shoots h where h.project_id = p.id and h.status = 'confirmed' and h.starts_at < now()")} as shoots_due,
      ${n("channels c where c.project_id = p.id and c.access = 'granted'")} as grants,
      ${n("jobs j where j.project_id = p.id and j.kind not in ('interview', 'support') and j.status = 'running' and j.created_at > now() - interval '15 minutes'")} as running,
      (select count(*)::int from (select distinct on (lock_key) status, created_at from jobs j where j.project_id = p.id and kind not in ('interview', 'support') order by lock_key, created_at desc) x
        where x.status = 'failed' or (x.status = 'running' and x.created_at < now() - interval '15 minutes')) as failed
    from projects p join "user" u on u.id = p.owner_id where u.role = 'client' order by p.created_at desc`);

  const tasks = list.flatMap((r) => {
    const t: [text: string, tab: string, who: Area | "owner"][] = [];
    const mine = () => t.filter(([, , who]) => (who === "owner" ? me.role === "admin" : can(me, who))).map(([text, tab]) => ({ r, text, tab }));
    if (r.payment) t.push([`دفع باقة ${r.payment}. اتأكد إن الفلوس وصلت`, "overview", "owner"]);
    else if (r.status === "lead" && r.briefed) t.push(["خلص ملف نشاطه ولسه ما دفعش", "overview", "clientEdit"]);
    if (r.requests) t.push(["طلب حاجة محتاجة رد منك", "overview", "clientEdit"]);
    if (r.status !== "active") return mine();
    if (r.booking) t.push([`حجز تصوير ${reelsCount(r.booking)}. اتأكد إن الفلوس وصلت`, "shoots", "owner"]);
    if (r.shoot_moves) t.push(["طلب ميعاد تصوير تاني", "shoots", "shoots"]);
    if (r.to_shoot) t.push([`جلسة تصوير مطلوبة لـ ${pieces(r.to_shoot)}`, "shoots", "shoots"]);
    if (r.shoots_due) t.push(["ميعاد التصوير عدّى. لو صورت، علّم الجلسة إنها خلصت", "shoots", "shoots"]);
    if (r.failed) t.push(["الذكاء الاصطناعي ما كملش شغل. محتاج إعادة", r.plan === "approved" ? "content" : "plan", "plan"]);
    if (r.plan === "draft") t.push(["الخطة جاهزة لمراجعتك", "plan", "plan"]);
    if (r.plan === "changes_requested") t.push(["طلب تعديل في الخطة", "plan", "plan"]);
    if (r.changes) t.push([`طلب تعديل في ${pieces(r.changes)}`, "content", "pieceEdit"]);
    if (r.drafts) t.push([`محتوى جاهز لمراجعتك: ${pieces(r.drafts)}`, "content", "pieceEdit"]);
    if (r.to_produce) t.push([`محتاج مونتاج: ${pieces(r.to_produce)}`, "content", "design"]);
    if (r.to_publish) t.push([`ميعاد النشر وصل لـ ${pieces(r.to_publish)}`, "content", "pieceEdit"]);
    if (r.grants) t.push(["ادّى صلاحية حساب. اتأكد إنها وصلت", "overview", "clientEdit"]);
    if (r.plan === "approved" && r.months > 0 && r.months < 3 && r.month_end) t.push([`محتوى الشهر ${r.months} معتمد. جهز الشهر ${r.months + 1}`, "content", "pieceEdit"]);
    return mine();
  });
  const waiting = can(me, "leads") ? await newLeads() : 0, title = (r: Row) => r.business || r.name;

  return (
    <>
      {list.some((r) => r.running) && <KeepFresh />}
      <h1>محتاج منك</h1>
      {waiting > 0 && <p className="notice"><Link href="/studio/site">{waiting === 1 ? "طلب جديد من الموقع مستني تكلمه" : `طلبات جديدة من الموقع مستنية ترد عليها: ${waiting}`}</Link></p>}
      {tasks.length ? <ul className="desk">{list.filter((r) => tasks.some((t) => t.r === r)).map((r) => (
        <li key={r.id}><h2><Link href={`/studio/clients/${r.id}`}>{title(r)}</Link></h2>
          <ul>{tasks.filter((t) => t.r === r).map(({ text, tab }) => <li key={text}><Link href={`/studio/clients/${r.id}?tab=${tab}`}>{text}</Link></li>)}</ul></li>))}</ul>
        : <p className="sub">مفيش حاجة مستنياك دلوقتي.</p>}
      <h2>كل العملاء</h2>
      {list.length ? <ul className="clients">{list.map((r) => (
        <li key={r.id}><Link href={`/studio/clients/${r.id}`}><b>{title(r)}</b><span>{r.name}</span><Tag status={r.status} /></Link></li>))}</ul>
        : <Empty title="لسه مفيش عملاء"><p>أول ما عميل يعمل حساب هيظهر هنا.</p></Empty>}
    </>
  );
}
