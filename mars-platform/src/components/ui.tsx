import Link from "next/link";
import type { ReactNode } from "react";
import { isDemo } from "@/lib/ai";
import { showDate } from "@/lib/dates";
import { isFilm, isPlan, type ShortPlan } from "@/lib/schemas";
import type { Item, Job, Media, Project, StrategyRow } from "@/lib/types";
import { SignOut } from "./auth-forms";
import { Deck } from "./deck";
import { CopyPost, DesignView } from "./design-view";
import type { BrandLook } from "./draw";
import { KeepFresh } from "./forms";
import { Nav, SectionTabs, type NavLink } from "./nav";
import { ScriptView } from "./script-view";

export function Brand() {
  return <Link href="/" className="brand"><img src="/mars-light.png" alt="Mars Business Solutions" width={564} height={146} /></Link>;
}
export async function Shell({ links, tabs, children }: { links: NavLink[]; tabs?: [string, string][]; children: ReactNode }) {
  return (
    <div className="app">
      <header className="top"><Brand /><Nav links={links} /><SignOut /></header>
      <main className="page">
        {(await isDemo()) && <p className="demo">وضع تجريبي: كلام الذكاء الاصطناعي هنا نصوص ثابتة، مش ردود حقيقية.</p>}
        {tabs && <SectionTabs tabs={tabs} label="أقسام حسابي" />}
        {children}
      </main>
    </div>
  );
}

const STATUS: Record<string, [string, string]> = {
  lead: ["لسه ما اشتركش", "wait"], active: ["مشترك", "good"], paused: ["متوقف", "off"],
  draft: ["عند فريق مارس", "off"], client_review: ["مستني العميل", "wait"], changes_requested: ["مطلوب تعديل", "act"],
  approved: ["معتمد", "good"], published: ["اتنشر", "good"],
  proposed: ["مستني تأكيد العميل", "wait"], confirmed: ["متأكد", "good"], change_requested: ["العميل طلب ميعاد تاني", "act"], done: ["اتصور", "good"],
  none: ["لسه من غير صلاحية", "off"], granted: ["العميل ادّى الصلاحية", "act"], verified: ["متوصل", "good"],
};
const FOR_CLIENT: Record<string, string> = {
  client_review: "مستني رأيك", changes_requested: "بنعدّل", proposed: "أكّد الميعاد", change_requested: "بنشوف ميعاد تاني", granted: "بنتأكد من الصلاحية", none: "محتاج صلاحية",
};
export function Tag({ status, client }: { status: string; client?: boolean }) {
  const [label, tone] = STATUS[status] ?? [status, "off"];
  return <span className={`tag ${tone}`}>{(client && FOR_CLIENT[status]) || label}</span>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty"><h2>{title}</h2>{children}</div>;
}
export function Working({ jobs, kind, label }: { jobs: Job[]; kind: Job["kind"]; label: string }) {
  const job = jobs.find((j) => j.kind === kind);
  if (job?.status === "running") return <div className="working" role="status"><KeepFresh /><i aria-hidden /><p><b>{label}</b>{job.step && <><br />{job.step}...</>}<br />ممكن ياخد كام دقيقة. تقدر تقفل الصفحة وترجع.</p></div>;
  if (job?.status === "failed") return <p className="notice error">{job.error}</p>;
  return null;
}

export function StrategyView({ row, project: p }: { row: StrategyRow; project: Project }) {
  const s = row.data;
  return isPlan(s) ? <Deck plan={s} name={p.brief.business_name || "البراند"} start={p.starts_on ?? s.start} /> : <ShortPlanView data={s} />;
}
function ShortPlanView({ data: s }: { data: ShortPlan }) {
  return (
    <article className="plan">
      <p className="lead">{s.summary}</p>
      <section className="months" aria-label="الشهور">
        {[s.month_1, s.month_2, s.month_3].map((m, i) => (
          <div key={i}><small>الشهر {i + 1}</small><h3>{m.theme}</h3><p>{m.focus}</p><p><b>الحملة:</b> {m.campaign}</p></div>
        ))}
      </section>
      <section><h2>الأهداف وهنقيسها إزاي</h2>
        <dl>{s.objectives.map((o, i) => <div key={i}><dt>{o.goal}</dt><dd>{o.metric}</dd></div>)}</dl></section>
      <section><h2>مكانك في السوق</h2><p>{s.positioning}</p><p><b>أسلوب الكلام:</b> {s.tone}</p></section>
      <section><h2>بنكلم مين</h2>
        <dl>{s.audiences.map((a, i) => <div key={i}><dt>{a.segment}</dt><dd>محتاج: {a.need}<br />هنقوله: {a.message}</dd></div>)}</dl></section>
      <section><h2>محاور المحتوى</h2>
        <dl>{s.pillars.map((p, i) => <div key={i}><dt>{p.name}</dt><dd>{p.purpose}<br />زي: {p.examples}</dd></div>)}</dl></section>
      <section><h2>القنوات</h2>
        <dl>{s.channels.map((c, i) => <div key={i}><dt dir="ltr">{c.platform}</dt><dd>{c.role}</dd></div>)}</dl></section>
      {s.shoots.length > 0 && <section><h2>جلسات التصوير</h2>
        <dl>{s.shoots.map((x, i) => <div key={i}><dt>الشهر {x.month}: {x.sessions === 0 ? "من غير تصوير" : x.sessions === 1 ? "جلسة واحدة" : x.sessions === 2 ? "جلستين" : `${x.sessions} جلسات`}</dt><dd>{x.reason}</dd></div>)}</dl></section>}
      <section><h2>الإعلانات الممولة</h2><p>{s.ads}</p></section>
      {s.assumptions.length > 0 && <section className="notice"><h2>محتاجين نتأكد من</h2><ul>{s.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul></section>}
    </article>
  );
}

export function ItemHead({ item, client }: { item: Item; client?: boolean }) {
  return (
    <summary>
      <span className="when">{showDate(item.scheduled_on)}</span>
      <span className="what"><b>{item.title}</b><small>{item.format} على <bdi>{item.platform}</bdi>{item.needs_shoot && "، محتاج تصوير"}</small></span>
      <Tag status={item.status} client={client} />
    </summary>
  );
}
export const lookOf = (p: Project, media: Media[]): BrandLook => ({ name: p.brief.business_name || "البراند", colors: p.colors,
  logo: media.find((m) => m.kind === "logo")?.id, photos: media.filter((m) => m.kind === "photo").map(({ id, note }) => ({ id, note })) });
/** A piece as it will be posted: the design, then the caption and hashtags. Filming notes follow for reels. */
export function ItemBody({ item, brand }: { item: Item; brand: BrandLook }) {
  const film = isFilm(item.format), hashtags = item.hashtags.join(" ");
  return (
    <div className={`piece ${item.design ? "drawn" : ""}`}>
      {item.design && <DesignView design={item.design} format={item.format} brand={brand} title={item.title} />}
      <div className="words">
        <div><h4>الكابشن</h4><p className="pre">{item.caption}</p><p className="hash">{hashtags}</p><CopyPost text={`${item.caption}\n\n${hashtags}`} /></div>
        {(film || !item.design) && <><ScriptView item={item} />
          {item.design_brief && <div><h4>{film ? "توجيه المونتاج" : "توجيه التنفيذ"}</h4><p>{item.design_brief}</p></div>}</>}
        {item.shot_list.length > 0 && <div><h4>اللقطات</h4><ul>{item.shot_list.map((s, i) => <li key={i}>{s}</li>)}</ul></div>}
        {item.asset_url && <p><a href={item.asset_url} target="_blank" rel="noopener noreferrer">افتح الملف النهائي</a></p>}
      </div>
    </div>
  );
}
