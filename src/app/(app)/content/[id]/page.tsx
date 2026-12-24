import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { advance, deleteContent, setStage } from "@/actions/work";
import { Act, CopyText, Form, Modal, Pick, ShareLink } from "@/components/client";
import { ContentForm } from "@/components/forms";
import { Comments, Due, Empty, Head, Panel, Who } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one, rows } from "@/lib/db";
import { clientList, comments, seesContent, team, TURN } from "@/lib/work";
import { can, FORMAT, nextStage, pathOf, PLATFORM, showDate, showTime, STAGE } from "@/lib/words";
export const metadata: Metadata = { title: "محتوى" };
const DONE: Record<string, string> = { idea: "الفكرة جاهزة", script: "الكتابة خلصت", shoot: "اتصور", make: "ابعته للمراجعة", review: "اعتمده وابعته للعميل", client: "العميل وافق", ready: "اتنشر" };

export default async function Piece({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), id = Number((await params).id) || 0;
  const c = await one(`select c.*, k.name client, k.phone, k.share_token, k.manager_id, w.name writer, w.color wc, m.name maker, m.color mc, t.name turn, t.color tc, s.title shoot, s.on_date shoot_on
    from content c join clients k on k.id = c.client_id left join users w on w.id = c.writer_id left join users m on m.id = c.maker_id left join users t on t.id = ${TURN} left join shoots s on s.id = c.shoot_id where c.id = $1 and ${seesContent(u)}`, [id]);
  if (!c) notFound();
  const [people, clients, talk, shoots] = await Promise.all([team(), clientList(u), comments("content", id), rows("select id, title, on_date from shoots where client_id = $1 and (status = 'planned' or id = $2) order by on_date nulls last", [c.client_id, c.shoot_id])]);
  const path = pathOf(c.format), at = path.indexOf(c.stage), next = nextStage(c.format, c.stage), held = c.stage === "review" && !can(u, "approve");
  return <><Head back={["/content", "المحتوى"]} title={c.title} sub={<><Link href={`/clients/${c.client_id}?tab=content`}>{c.client}</Link>، {FORMAT[c.format]}{c.publish_on && `، ينزل ${showDate(c.publish_on)}`}{c.publish_at && ` ${showTime(c.publish_at)}`}</>}>
      <Modal wide title="تعديل المحتوى" label="تعديل"><ContentForm c={c} team={people} clients={clients} shoots={shoots} /></Modal>
      {c.stage !== "published" && (u.role === "owner" || can(u, "clients") || c.manager_id === u.id) && <Act action={deleteContent} data={{ id }} className="btn quiet-danger" ask={`هيتمسح «${c.title}» بالسكريبت والتعليقات.`}>امسح</Act>}</Head>
    <ol className="path" aria-label="المراحل">{path.map((k, i) => <li key={k} data-done={i < at || c.stage === "published" || undefined} aria-current={i === at ? "step" : undefined}>{STAGE[k][0]}</li>)}</ol>
    {next && <div className="turn"><p>{held ? "مستني حد عنده صلاحية المراجعة يعتمده." : c.stage === "review" ? "راجعه، وبعد الاعتماد هيظهر للعميل في صفحته." : c.turn ? <>الدور على <Who name={c.turn} color={c.tc} /></> : "محدش متحدد للمرحلة دي. حدده من «تعديل»."}</p>
      {["review", "client"].includes(c.stage) && !held && <Modal title="رجّعه للتعديل" label="رجّعه بملاحظة"><Form action={setStage} hidden={{ id, stage: "make" }} submit="رجّعه"><label>إيه المطلوب يتعدل<textarea name="note" rows={4} required autoFocus /></label></Form></Modal>}
      {!held && <Act action={advance} data={{ id, from: c.stage }} className="btn primary">{DONE[c.stage]}</Act>}</div>}
    {c.stage === "client" && <Panel title="ابعته للعميل"><p className="hint">الرابط بيفتح صفحة {c.client}، ومنها يوافق أو يطلب تعديل من غير حساب.</p><ShareLink path={`/c/${c.share_token}`} phone={c.phone} text={`أهلًا، فيه محتوى جديد من مارس مستني رأيك:`} /></Panel>}
    {c.client_note && c.stage !== "published" && <Panel title="العميل طلب" className="warn"><p className="pre">{c.client_note}</p></Panel>}
    <div className="split"><div>
      {!c.idea && !c.script && !c.caption && <Empty title="لسه فاضي"><p>اكتب الفكرة والسكريبت والكابشن من «تعديل».</p></Empty>}
      {c.idea && <Panel title="الفكرة"><p className="pre">{c.idea}</p></Panel>}{c.script && <Panel title="السكريبت" action={<CopyText text={c.script}>انسخ</CopyText>}><p className="pre script">{c.script}</p></Panel>}{c.caption && <Panel title="الكابشن" action={<CopyText text={c.caption}>انسخ</CopyText>}><p className="pre">{c.caption}</p></Panel>}
      <Comments about="content" id={id} list={talk} /></div>
      <Panel className="facts"><dl><div><dt>المرحلة</dt><dd><Pick action={setStage} data={{ id }} name="stage" label="المرحلة" value={c.stage} options={path.map((k) => [k, STAGE[k][0]])} /></dd></div>
        <div><dt>الكتابة</dt><dd><Who name={c.writer} color={c.wc} /></dd></div><div><dt>{c.format === "reel" ? "التصوير والمونتاج" : "التصميم"}</dt><dd><Who name={c.maker} color={c.mc} /></dd></div>
        <div><dt>النشر</dt><dd>{c.publish_on ? <Due on={c.publish_on} done={c.stage === "published"} /> : "من غير ميعاد"}</dd></div><div><dt>المنصات</dt><dd>{c.platforms.map((p: string) => PLATFORM[p]).join("، ") || "-"}</dd></div>
        {c.shoot && <div><dt>التصوير</dt><dd>{c.shoot}{c.shoot_on && `، ${showDate(c.shoot_on)}`}</dd></div>}{c.file_url && <div><dt>الملف</dt><dd><a href={c.file_url} target="_blank" rel="noreferrer">افتح الملف</a></dd></div>}{c.post_url && <div><dt>البوست</dt><dd><a href={c.post_url} target="_blank" rel="noreferrer">افتح البوست</a></dd></div>}</dl></Panel></div></>;
}
