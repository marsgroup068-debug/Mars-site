import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteTask, setTask, toggleCheck } from "@/actions/work";
import { Act, Modal, Pick } from "@/components/client";
import { TaskForm } from "@/components/forms";
import { Comments, Due, Head, Panel, Tag, Who } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { clientList, comments, seesTask, team } from "@/lib/work";
import { can, PRIORITY, showStamp, TASK } from "@/lib/words";
export const metadata: Metadata = { title: "مهمة" };

export default async function Task({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), id = Number((await params).id) || 0;
  const t = await one(`select t.*, k.name client, a.name assignee, a.color, b.name author from tasks t left join clients k on k.id = t.client_id left join users a on a.id = t.assignee_id left join users b on b.id = t.created_by where t.id = $1 and ${seesTask(u)}`, [id]);
  if (!t) notFound();
  const [people, clients, talk] = await Promise.all([team(), clientList(u), comments("task", id)]);
  const approve = t.status === "review" && (can(u, "approve") || (t.created_by === u.id && t.assignee_id !== u.id)), next = { todo: ["doing", "ابدأ فيها"], doing: ["done", "خلصت"], done: ["doing", "افتحها تاني"] }[t.status as string];
  return <><Head back={["/tasks", "المهام"]} title={t.title} sub={t.client ? <Link href={`/clients/${t.client_id}`}>{t.client}</Link> : "شغل داخلي"}>
      <Modal title="تعديل المهمة" label="تعديل"><TaskForm t={t} team={people} clients={clients} me={u.id} /></Modal>
      {(u.role === "owner" || t.created_by === u.id) && <Act action={deleteTask} data={{ id }} className="btn quiet-danger" ask={`هتتمسح «${t.title}» وكل التعليقات اللي عليها.`}>امسح</Act>}
      {next && <Act action={setTask} data={{ id, status: next[0] }} className={t.status === "done" ? "btn" : "btn primary"}>{next[1]}</Act>}
      {approve && <><Act action={setTask} data={{ id, status: "doing" }}>رجّعها</Act><Act action={setTask} data={{ id, status: "done" }} className="btn primary">اعتمدها</Act></>}</Head>
    <div className="split"><div>
      {t.details && <Panel title="التفاصيل"><p className="pre">{t.details}</p></Panel>}
      {!!t.checklist.length && <Panel title="الخطوات"><ul className="steps">{t.checklist.map((c: { text: string; done: boolean }, i: number) => <li key={i}><Act action={toggleCheck} data={{ id, i }} className="tick" label={c.done ? "رجّعها" : "خلصت"}><i data-on={c.done || undefined} /><span>{c.text}</span></Act></li>)}</ul></Panel>}
      <Comments about="task" id={id} list={talk} /></div>
      <Panel className="facts"><dl><div><dt>الحالة</dt><dd><Pick action={setTask} data={{ id }} name="status" label="الحالة" value={t.status} options={Object.entries(TASK).map(([k, v]) => [k, v[0]])} /></dd></div>
        <div><dt>على مين</dt><dd><Who name={t.assignee} color={t.color} /></dd></div><div><dt>التسليم</dt><dd>{t.due_on ? <Due on={t.due_on} done={t.status === "done"} /> : "من غير ميعاد"}</dd></div>
        <div><dt>الأولوية</dt><dd><Tag of={PRIORITY} k={t.priority} /></dd></div>{t.needs_review && <div><dt>المراجعة</dt><dd>لازم اعتماد</dd></div>}
        {t.link && <div><dt>الملفات</dt><dd><a href={t.link} target="_blank" rel="noreferrer">افتح الرابط</a></dd></div>}<div><dt>اللي ضافها</dt><dd>{t.author ?? "-"}، {showStamp(t.created_at)}</dd></div></dl></Panel></div></>;
}
