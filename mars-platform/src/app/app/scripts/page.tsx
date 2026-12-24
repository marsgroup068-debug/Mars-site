import type { Metadata } from "next";
import Link from "next/link";
import { Answer } from "@/components/answer";
import { ActionForm, KeepFresh } from "@/components/forms";
import { CIRCLE, Rings } from "@/components/script-view";
import { Empty, Tag, Working } from "@/components/ui";
import { reelsCount } from "@/lib/count";
import { rows } from "@/lib/db";
import { showDateTime, showDay } from "@/lib/dates";
import { isFilm, lengthOf, STAGES } from "@/lib/schemas";
import { requireClient } from "@/lib/session";
import type { Shoot } from "@/lib/types";
import { getFilming, getItems, latestJobs } from "@/lib/workflow";
import { answerContent, answerShoot } from "../actions";

export const metadata: Metadata = { title: "السكريبتات" };
export default async function Page({ searchParams }: PageProps<"/app/scripts">) {
  const { project: p } = await requireClient(), wanted = (await searchParams).circle;
  const [all, jobs, shoots, filming] = await Promise.all([getItems(p.id), latestJobs(p.id), rows<Shoot>("select * from shoots where project_id = $1 order by starts_at desc", [p.id]), getFilming(p.id)]);
  const items = all.filter((i) => i.status !== "draft" && isFilm(i.format)), waiting = items.filter((i) => i.status === "client_review");
  const circle = STAGES.find((s) => s === wanted), shown = circle ? items.filter((i) => i.reel?.stage === circle) : items;
  const unplanned = all.filter((i) => i.booked && !i.shoot_id && !i.asset_url).length + filming.left;
  const writing = jobs.some((j) => j.kind === "content" && j.status === "running");
  return (
    <>
      <h1>السكريبتات</h1>
      <p className="sub">كل ريل هيتصور، من الهوك لحد الـ CTA. تقدر تعدّل أي سكريبت لحد يوم تصويره.</p>
      <Working jobs={jobs} kind="content" label="بنكتب محتوى الشهر" />
      {jobs.some((j) => j.kind === "rewrite" && j.status === "running") && <KeepFresh />}
      {filming.pending ? <p className="notice">حجز تصوير {reelsCount(filming.pending.reels)} وصلنا، وبنأكد الدفع.</p>
        : unplanned > 0 ? <p className="notice good">تصوير {reelsCount(unplanned)} محجوز ومدفوع. {filming.left > 0 ? "اعتمد سكريبتاتهم عشان نحدد الميعاد." : "هنبعتلك الميعاد هنا."}</p>
        : p.shoots_per_month === 0 && items.length > 0 && <div className="toolbar"><p>صوّر بموبايلك، أو خلي فريق مارس يصور ويعمل المونتاج.</p><Link className="btn quiet" href="/app/scripts/book">احجز تصوير</Link></div>}
      {shoots.map((s) => (
        <details className="shoot" key={s.id} open={s.status !== "done"}>
          <summary><b>تصوير {showDateTime(s.starts_at)}</b><Tag status={s.status} client /></summary>
          <p><b>المكان:</b> {s.location}</p>{s.notes && <p><b>جهّز قبلها:</b> {s.notes}</p>}
          <p><b>هنصور:</b></p><ul>{all.filter((i) => i.shoot_id === s.id).map((i) => <li key={i.id}><Link href={`/app/scripts/${i.id}`}>{i.title}</Link></li>)}</ul>
          {s.client_note && <p className="notice"><b>طلبك:</b> {s.client_note}</p>}
          {s.status === "proposed" && <Answer action={answerShoot} id={s.id} yes="أكّد الميعاد" no="ميعاد تاني" ask="إيه المواعيد اللي تناسبك؟" />}
        </details>))}
      {!items.length && !writing && <Empty title="سكريبتات الريلز هتظهر هنا"><p>أول ما تعتمد الخطة، بنكتب سكريبتات أول شهر كاملة وجاهزة للتصوير.</p><Link className="btn primary" href="/app/plan">افتح الخطة</Link></Empty>}
      {waiting.length > 0 && <div className="toolbar"><p>{waiting.length} مستنيين رأيك</p>
        <Link className="btn primary" href={`/app/scripts/${waiting[0]!.id}`}>ابدأ المراجعة</Link>
        {waiting.length > 1 && <ActionForm action={answerContent} submit="اعتمد الكل" tone="quiet" ask={`تعتمد ${waiting.length} سكريبت مرة واحدة؟`}><input type="hidden" name="approve" value="yes" /><input type="hidden" name="part" value="scripts" /></ActionForm>}</div>}
      {items.some((i) => i.reel) && <nav className="circles" aria-label="دواير الجمهور">
        {STAGES.map((s) => <Link key={s} scroll={false} href={circle === s ? "/app/scripts" : `?circle=${s}`} aria-current={circle === s ? "true" : undefined}><Rings stage={s} size={44} />
          <span><b>{CIRCLE[s].name} <bdi>{s}</bdi></b><small>{CIRCLE[s].aim}</small></span><strong>{items.filter((i) => i.reel?.stage === s).length}</strong></Link>)}</nav>}
      {circle && <p className="hint">بنعرض سكريبتات دايرة {CIRCLE[circle].name} بس. <Link href="/app/scripts" scroll={false}>اعرض الكل</Link></p>}
      {[1, 2, 3].map((m) => {
        const list = shown.filter((i) => i.month === m);
        return list.length > 0 && <section key={m}><h2>الشهر {m}</h2><ul className="lines-list">{list.map((i) => (
          <li key={i.id}><Link href={`/app/scripts/${i.id}`}><Rings stage={i.reel?.stage} size={30} /><span><b>{i.hook}</b><small>{i.title}، {showDay(i.scheduled_on)}{i.reel && `، ${lengthOf(i.reel)} ثانية`}{i.needs_shoot && "، بتصوير مارس"}</small></span><Tag status={i.status} client /></Link></li>))}</ul></section>;
      })}
    </>
  );
}
