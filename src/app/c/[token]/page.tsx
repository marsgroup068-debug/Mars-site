import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { clientAnswer } from "@/actions/work";
import { Form, Modal } from "@/components/client";
import { LineKey, Tag } from "@/components/ui";
import { one, rows } from "@/lib/db";
import { FORMAT, monthOf, PLATFORM, showDay, showMonth, STAGE, STAGES, today } from "@/lib/words";
export const metadata: Metadata = { title: "محتوى الشهر" };
/** What a client sees with their secret link: finished work only, never drafts, notes or money. */
export default async function ClientPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, k = await one("select id, name from clients where share_token = $1 and status <> 'ended'", [token]);
  if (!k) notFound();
  const month = monthOf(today()), all = await rows("select id, title, format, platforms, stage, publish_on, caption, script, file_url, post_url from content where client_id = $1 and (month >= $2 or stage = 'client') order by publish_on nulls last, id", [k.id, month]);
  const wait = all.filter((c) => c.stage === "client"), next = all.filter((c) => c.stage === "ready"), out = all.filter((c) => c.stage === "published").reverse();
  const Row = ({ c }: { c: (typeof all)[number] }) => <li><span><b>{c.title}</b><small>{FORMAT[c.format]}{c.publish_on && `، ${showDay(c.publish_on)}`}</small></span>{c.stage === "published" && c.post_url ? <a href={c.post_url} target="_blank" rel="noreferrer">شوفه</a> : <Tag of={STAGE} k={c.stage} />}</li>;
  return <div className="public"><header><img src="/mars-light.png" alt="Mars Business Solutions" width={564} height={146} /><h1>{k.name}</h1><p>{showMonth(month)}</p>{!!all.length && <><span className="line" aria-hidden>{[...all].sort((a, b) => STAGES.indexOf(b.stage) - STAGES.indexOf(a.stage)).map((c) => <i key={c.id} data-stage={c.stage} />)}</span><LineKey /></>}</header>
    <main><section><h2>{wait.length ? "مستني رأيك" : "مفيش حاجة مستنية رأيك"}</h2>{!wait.length && <p className="hint">أول ما محتوى يجهز للمراجعة هيظهر هنا.</p>}
      {wait.map((c) => <article key={c.id}><header><h3>{c.title}</h3><p>{FORMAT[c.format]}{!!c.platforms.length && ` على ${c.platforms.map((p: string) => PLATFORM[p]).join("، ")}`}{c.publish_on && `، ينزل ${showDay(c.publish_on)}`}</p></header>
        {c.file_url && <a className="btn" href={c.file_url} target="_blank" rel="noreferrer">افتح {c.format === "reel" ? "الفيديو" : "التصميم"}</a>}{c.script && !c.file_url && <><h4>السكريبت</h4><p className="pre">{c.script}</p></>}{c.caption && <><h4>الكلام المكتوب مع البوست</h4><p className="pre">{c.caption}</p></>}
        <footer><Modal title="إيه اللي محتاج يتعدل؟" label="محتاج تعديل"><Form action={clientAnswer} hidden={{ token, id: c.id, answer: "no" }} submit="ابعت التعديل"><textarea name="note" rows={5} aria-label="التعديل المطلوب" required autoFocus maxLength={2000} /></Form></Modal><Form action={clientAnswer} hidden={{ token, id: c.id, answer: "yes" }} submit="موافق" /></footer></article>)}</section>
      {!!next.length && <section><h2>هينزل قريب</h2><ul>{next.map((c) => <Row key={c.id} c={c} />)}</ul></section>}{!!out.length && <section><h2>اتنشر</h2><ul>{out.map((c) => <Row key={c.id} c={c} />)}</ul></section>}</main></div>;
}
