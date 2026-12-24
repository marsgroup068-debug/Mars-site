import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { setTask } from "@/actions/work";
import { Board, Filter, Modal, Pick } from "@/components/client";
import { TaskForm } from "@/components/forms";
import { Due, Empty, Head, Tag, Who } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rows } from "@/lib/db";
import { clientList, seesTask, team } from "@/lib/work";
import { addDays, can, ltr, num, PRIORITY, showDate, TASK, today } from "@/lib/words";
export const metadata: Metadata = { title: "المهام" };

export default async function Tasks({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const u = await requireUser(), s = await searchParams, view = s.view === "list" ? "list" : "board", who = s.who === "me" ? u.id : Number(s.who) || null, client = Number(s.client) || null, status = Object.hasOwn(TASK, s.status ?? "") ? s.status : null;
  const [people, clients, list] = await Promise.all([team(), clientList(u), rows(`select t.*, k.name client, a.name assignee, a.color, (select count(*) from comments where about = 'task' and ref_id = t.id) talk
    from tasks t left join clients k on k.id = t.client_id left join users a on a.id = t.assignee_id where ${seesTask(u)} and ($1::int is null or t.assignee_id = $1) and ($2::int is null or t.client_id = $2) and ($3::text is null or t.status = $3)
    and (t.status <> 'done' or t.done_at > now() - make_interval(days => $4)) and (not $5 or (t.status <> 'done' and t.due_on < $6))
    order by case when t.status = 'done' then t.done_at end desc, t.due_on nulls last, array_position(array['urgent','high','normal','low'], t.priority), t.id limit 500`, [who, client, status, view === "list" ? 90 : 14, s.late === "1", today()])]);
  const keep = new URLSearchParams(Object.entries(s).filter(([k]) => k !== "view")), done = (t: (typeof list)[number]) => t.status === "done";
  const face = (t: (typeof list)[number]) => <Link href={`/tasks/${t.id}`}>{t.priority !== "normal" && t.priority !== "low" && <Tag of={PRIORITY} k={t.priority} />}<b>{t.title}</b><small>{t.client ?? "شغل داخلي"}{!!t.checklist.length && `، ${ltr(`${t.checklist.filter((c: { done: boolean }) => c.done).length}/${t.checklist.length}`)} خطوات`}{!!t.talk && `، ${num(t.talk)} تعليق`}</small><span className="end"><Who name={t.assignee} color={t.color} /><Due on={t.due_on} done={done(t)} /></span></Link>;
  return <><Head title="المهام"><Modal title="مهمة جديدة" label={<><Plus />مهمة جديدة</>} className="btn primary"><TaskForm team={people} clients={clients} me={u.id} t={{ client_id: client }} /></Modal></Head>
    <div className="filters"><nav className="seg" aria-label="طريقة العرض"><Link href={`/tasks?${keep}`} aria-current={view === "board" ? "page" : undefined}>لوحة</Link><Link href={`/tasks?${keep}&view=list`} aria-current={view === "list" ? "page" : undefined}>قايمة</Link></nav>
      {can(u, "all_work") && <Filter name="who" label="الموظف" value={s.who === "me" ? "me" : String(who ?? "")} options={[["", "كل الفريق"], ["me", "مهامي أنا"], ...people.filter((p) => p.id !== u.id).map((p) => [p.id, p.name] as [number, string])]} />}
      <Filter name="client" label="العميل" value={String(client ?? "")} options={[["", "كل العملاء"], ...clients.map((c) => [c.id, c.name] as [number, string])]} />
      <Filter name="late" label="الميعاد" value={s.late === "1" ? "1" : ""} options={[["", "كل المواعيد"], ["1", "المتأخر بس"]]} />
      <Filter name="status" label="الحالة" value={status ?? ""} options={[["", "كل الحالات"], ...Object.entries(TASK).map(([k, v]) => [k, v[0]] as [string, string])]} /></div>
    {!list.length ? <Empty title={who || client || status || s.late ? "مفيش مهام بالاختيارات دي" : "مفيش مهام لسه"}><p>ضيف مهمة وحدد هي على مين وميعادها، وهيوصله إشعار.</p></Empty>
      : view === "board" ? <Board field="status" action={setTask} cols={Object.entries(TASK).map(([k, v]) => [k, v[0], v[1]])} cards={list.map((t) => ({ id: t.id, col: t.status, node: face(t) }))} />
        : <div className="table"><table><thead><tr><th>المهمة</th><th>العميل</th><th>على مين</th><th>التسليم</th><th>الأولوية</th><th>الحالة</th></tr></thead><tbody>{list.map((t) => <tr key={t.id}><td><Link href={`/tasks/${t.id}`}>{t.title}</Link></td><td data-l="العميل">{t.client ?? "داخلي"}</td><td data-l="على مين"><Who name={t.assignee} color={t.color} /></td><td data-l="التسليم"><Due on={t.due_on} done={done(t)} /></td><td data-l="الأولوية"><Tag of={PRIORITY} k={t.priority} /></td><td data-l="الحالة"><Pick action={setTask} data={{ id: t.id }} name="status" label="الحالة" value={t.status} options={Object.entries(TASK).map(([k, v]) => [k, v[0]])} /></td></tr>)}</tbody></table></div>}
    {view === "board" && <p className="hint">المهام اللي خلصت بتفضل هنا أسبوعين (من {showDate(addDays(today(), -14))})، وفي القايمة 3 شهور.</p>}
  </>;
}
