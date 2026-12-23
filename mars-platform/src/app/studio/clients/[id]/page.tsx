import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/forms";
import { Empty, ItemBody, ItemHead, StrategyView, Tag, Working } from "@/components/ui";
import { one, rows } from "@/lib/db";
import { showDateTime } from "@/lib/dates";
import { BRIEF_FIELDS, FORMATS, PLATFORMS } from "@/lib/schemas";
import { requireAdmin } from "@/lib/session";
import type { Channel, Item, Job, Project, Resource, Shoot } from "@/lib/types";
import { money, pieces } from "@/lib/count";
import { getItems, pendingPayment, getMessages, getProject, itemsToShoot, latestJobs, latestStrategy, missingFields } from "@/lib/workflow";
import * as act from "../../actions";

export const metadata: Metadata = { title: "ملف عميل" };
const TABS = [["overview", "الملف والاشتراك"], ["plan", "الخطة"], ["content", "المحتوى"], ["shoots", "التصوير"]] as const;

export default async function Page({ params, searchParams }: PageProps<"/studio/clients/[id]">) {
  await requireAdmin();
  const p = await getProject((await params).id);
  if (!p) notFound();
  const wanted = (await searchParams).tab;
  const tab = TABS.find(([k]) => k === wanted)?.[0] ?? "overview";
  const [owner, jobs] = await Promise.all([one<{ name: string; email: string }>(`select name, email from "user" where id = $1`, [p.owner_id]), latestJobs(p.id)]);
  return (
    <>
      <p><Link href="/studio">كل العملاء</Link></p>
      <div className="title"><h1>{p.brief.business_name || owner!.name}</h1><Tag status={p.status} /></div>
      <p className="sub">{owner!.name}، <bdi>{owner!.email}</bdi></p>
      <nav className="tabs" aria-label="أقسام العميل">{TABS.map(([k, label]) => <Link key={k} href={`?tab=${k}`} aria-current={k === tab ? "page" : undefined}>{label}</Link>)}</nav>
      {tab === "overview" && <Overview p={p} />}
      {tab === "plan" && <Plan p={p} jobs={jobs} />}
      {tab === "content" && <Content p={p} jobs={jobs} />}
      {tab === "shoots" && <Shoots p={p} />}
    </>
  );
}
const Id = ({ p, id }: { p: Project; id?: string }) => <><input type="hidden" name="project" value={p.id} />{id && <input type="hidden" name="id" value={id} />}</>;

async function Overview({ p }: { p: Project }) {
  const [messages, support, payment, requests, channels, usage] = await Promise.all([getMessages(p.id), getMessages(p.id, "support"), pendingPayment(p.id),
    rows<{ id: string; note: string }>("select id, note from team_requests where project_id = $1 and not done order by created_at", [p.id]), rows<Channel>("select * from channels where project_id = $1 order by created_at", [p.id]),
    one<{ input: number; output: number }>("select coalesce(sum(input_tokens), 0)::int as input, coalesce(sum(output_tokens), 0)::int as output from ai_usage where project_id = $1", [p.id])]);
  const missing = missingFields(p.brief);
  return (
    <div className="two">
      <section>
        <h2>ملف النشاط</h2>
        <p className="sub">{p.brief_completed_at ? "العميل اعتمده." : missing.length ? `ناقص: ${missing.map((f) => f.label).join("، ")}.` : "الأساسيات كاملة، والعميل لسه ما اعتمدش."}</p>
        <ActionForm action={act.saveBrief} submit="احفظ الملف" className="stack"><Id p={p} />
          {BRIEF_FIELDS.map((f) => <label key={f.key}>{f.label}<textarea name={f.key} rows={2} defaultValue={p.brief[f.key] ?? ""} maxLength={3000} /></label>)}
          {!p.brief_completed_at && <label className="check"><input type="checkbox" name="complete" /> اعتمد الملف بدل العميل</label>}
        </ActionForm>
      </section>
      <section>
        {payment && <div className="notice"><h2>دفعة مستنية تأكيد</h2>
          <p><b>{payment.package_name}</b>، {money(payment.amount, payment.currency)}<br />موبايل: <bdi>{payment.phone}</bdi><br />رقم العملية: <bdi>{payment.reference}</bdi></p>
          <p>أول ما تأكد، الاشتراك يتفعل والخطة تتكتب لوحدها.</p>
          <div className="row"><ActionForm action={act.confirmPayment} submit="الفلوس وصلت" ask="اتأكدت إن المبلغ وصل فعلا؟"><Id p={p} id={payment.id} /></ActionForm>
            <ActionForm action={act.rejectPayment} submit="ما وصلتش" tone="danger" ask="ترفض الدفعة؟ العميل هيقدر يبعت تاني."><Id p={p} id={payment.id} /></ActionForm></div></div>}
        {requests.map((r) => <div className="notice" key={r.id}><p><b>العميل محتاج:</b> {r.note}</p><ActionForm action={act.closeRequest} submit="خلصت" tone="quiet"><Id p={p} id={r.id} /></ActionForm></div>)}
        <h2>الاشتراك</h2>
        <ActionForm action={act.saveSubscription} submit="احفظ الاشتراك" className="stack"><Id p={p} />
          <label>الحالة<select name="status" defaultValue={p.status}><option value="lead">لسه ما اشتركش</option><option value="active">مشترك</option><option value="paused">متوقف</option></select></label>
          <label>اسم الباقة<input name="package_name" defaultValue={p.package_name} maxLength={100} /></label>
          <label>قطع المحتوى في الشهر<input name="posts_per_month" type="number" min={1} max={60} required defaultValue={p.posts_per_month} /></label>
          <label>جلسات التصوير في الشهر<input name="shoots_per_month" type="number" min={0} max={12} required defaultValue={p.shoots_per_month} /></label>
          <label>أول يوم نشر<input name="starts_on" type="date" defaultValue={p.starts_on ?? ""} /><small>لو فاضي، هيبدأ بعد أسبوع من تجهيز المحتوى</small></label>
        </ActionForm>
        <h2>الحسابات</h2>
        {channels.length ? <ul className="channels">{channels.map((c) => <li key={c.id}><span><b dir="ltr">{c.platform}</b><a href={c.url} target="_blank" rel="noopener noreferrer" dir="ltr">{c.url}</a></span><Tag status={c.access} />
          <ActionForm action={act.verifyChannel} submit={c.access === "verified" ? "الصلاحية اتلغت" : "الصلاحية وصلت"} tone="quiet"><Id p={p} id={c.id} />{c.access !== "verified" && <input type="hidden" name="ok" value="1" />}</ActionForm></li>)}</ul>
          : <p className="sub">العميل لسه ما ضافش حسابات.</p>}
        <h2>جلسة التعارف</h2>
        {messages.length ? <details><summary>اقرا المحادثة</summary><div className="lines">{messages.map((m) => <p key={m.id} className={m.role === "user" ? "me" : "them"}>{m.content}</p>)}</div></details> : <p className="sub">لسه ما بدأتش.</p>}
        {support.length > 0 && <details><summary>محادثة مدير الحساب</summary><div className="lines">{support.map((m) => <p key={m.id} className={m.role === "user" ? "me" : "them"}>{m.content}</p>)}</div></details>}
        <h2>الدعم</h2>
        <ActionForm action={act.resetPassword} submit="اعمل كلمة مرور مؤقتة" tone="quiet" ask="كلمة مرور العميل الحالية هتقف وهيخرج من كل أجهزته. تكمل؟"><Id p={p} /></ActionForm>
        <p className="hint">استهلاك الذكاء الاصطناعي: {(usage!.input / 1000).toFixed(1)} ألف توكن داخل، {(usage!.output / 1000).toFixed(1)} ألف خارج.</p>
      </section>
    </div>
  );
}

const PLAN_LABELS: Record<string, string> = {
  summary: "الملخص", positioning: "مكانه في السوق", tone: "أسلوب الكلام", objectives: "الأهداف", goal: "الهدف", metric: "المقياس", audiences: "الجمهور", segment: "الشريحة",
  shoots: "التصوير", reason: "السبب", need: "محتاج إيه", message: "الرسالة", pillars: "محاور المحتوى", name: "الاسم", purpose: "الغرض", examples: "أمثلة", channels: "القنوات", role: "دورها",
  month_1: "الشهر 1", month_2: "الشهر 2", month_3: "الشهر 3", theme: "العنوان", focus: "التركيز", campaign: "الحملة", ads: "الإعلانات الممولة", assumptions: "محتاج تأكيد",
};
function PlanFields({ value, path = "", label = "" }: { value: unknown; path?: string; label?: string }) {
  if (typeof value === "number") return null;
  if (typeof value === "string") return path.endsWith(".platform") ? <p dir="ltr"><b>{value}</b></p> : <label>{label}<textarea name={path} rows={2} defaultValue={value} /></label>;
  const entries = Array.isArray(value) ? value.map((v, i) => [String(i), v, `${label} ${i + 1}`] as const) : Object.entries(value as object).map(([k, v]) => [k, v, PLAN_LABELS[k] ?? k] as const);
  const inner = entries.map(([k, v, l]) => <PlanFields key={k} value={v} path={path ? `${path}.${k}` : k} label={l} />);
  return label ? <fieldset><legend>{label}</legend>{inner}</fieldset> : <>{inner}</>;
}

async function Plan({ p, jobs }: { p: Project; jobs: Job[] }) {
  const s = await latestStrategy(p.id);
  const busy = jobs.some((j) => j.kind === "strategy" && j.status === "running");
  const open = s && (s.status === "draft" || s.status === "changes_requested");
  return (
    <>
      <Working jobs={jobs} kind="strategy" label="بنكتب الخطة" />
      {!s && !busy && (p.status === "active" && p.brief_completed_at
        ? <ActionForm action={act.generatePlan} submit="اكتب الخطة"><Id p={p} /></ActionForm>
        : <Empty title="لسه بدري على الخطة"><p>{p.brief_completed_at ? "لسه مستنيين تأكيد الدفع." : "العميل لسه ما اعتمدش ملف نشاطه."}</p></Empty>)}
      {s && <>
        <div className="title"><h2>النسخة {s.version}</h2><Tag status={s.status} /></div>
        {s.client_note && <p className="notice"><b>العميل طلب:</b> {s.client_note}</p>}
        {open && !busy && <div className="toolbar"><ActionForm action={act.sendPlan} submit="ابعتها للعميل"><Id p={p} id={s.id} /></ActionForm></div>}
        <StrategyView data={s.data} />
        {!busy && s.status !== "approved" && <details><summary>خلي الذكاء الاصطناعي يعدلها</summary>
          <ActionForm action={act.generatePlan} submit="اكتب نسخة جديدة" className="stack"><Id p={p} /><label>التعديلات المطلوبة<textarea name="instructions" rows={4} required defaultValue={s.client_note} /></label></ActionForm></details>}
        {open && !busy && <details><summary>عدّلها بإيدك</summary><ActionForm key={s.id} action={act.savePlan} submit="احفظ التعديل" className="stack"><Id p={p} id={s.id} /><PlanFields value={s.data} /></ActionForm></details>}
      </>}
    </>
  );
}

async function Content({ p, jobs }: { p: Project; jobs: Job[] }) {
  const [items, s, resources] = await Promise.all([getItems(p.id), latestStrategy(p.id), rows<Resource>("select * from resources where project_id is null or project_id = $1 order by kind, title", [p.id])]);
  const busy = jobs.some((j) => j.kind === "content" && j.status === "running");
  const next = [1, 2, 3].find((m) => !items.some((i) => i.month === m));
  const drafts = items.filter((i) => i.status === "draft").length;
  return (
    <>
      <Working jobs={jobs} kind="content" label="بنكتب محتوى الشهر" />
      {s?.status !== "approved" ? <Empty title="لسه بدري على المحتوى"><p>المحتوى بيبدأ لوحده أول ما العميل يعتمد الخطة.</p></Empty> : !busy && <div className="toolbar">
        {drafts > 0 && <ActionForm action={act.sendContent} submit={`ابعت ${pieces(drafts)} للعميل`} ask="راجعت القطع كلها؟ هتوصل للعميل دلوقتي."><Id p={p} /></ActionForm>}
        {next && <ActionForm action={act.generateContent} submit={`جهز محتوى الشهر ${next}`} tone={drafts ? "quiet" : "primary"}><Id p={p} /><input type="hidden" name="month" value={next} /></ActionForm>}
      </div>}
      {resources.length > 0 && items.length > 0 && <details><summary>القوالب والموارد ({resources.length})</summary><ul>{resources.map((r) => <li key={r.id}><a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a> {r.notes}</li>)}</ul></details>}
      {[1, 2, 3].map((m) => {
        const list = items.filter((i) => i.month === m);
        return list.length > 0 && <section key={m}><h2>الشهر {m}</h2><div className="items">{list.map((i) => <Piece key={i.id} p={p} i={i} job={jobs.find((j) => j.lock_key === `rewrite:${i.id}`)} />)}</div></section>;
      })}
    </>
  );
}
function Piece({ p, i, job }: { p: Project; i: Item; job?: Job }) {
  const open = i.status === "draft" || i.status === "changes_requested";
  const busy = job?.status === "running";
  return (
    <details><ItemHead item={i} /><ItemBody item={i} />
      {i.client_note && <p className="notice"><b>العميل طلب:</b> {i.client_note}</p>}
      {job && open && <Working jobs={[job]} kind="rewrite" label="بنعدّل القطعة" />}
      {open && !busy && <>
        <div className="row"><ActionForm action={act.sendContent} submit="ابعتها للعميل"><Id p={p} id={i.id} /></ActionForm>
          <ActionForm action={act.removeItem} submit="امسحها" tone="danger" ask="تمسح القطعة دي؟ مش هترجع."><Id p={p} id={i.id} /></ActionForm></div>
        <details><summary>خلي الذكاء الاصطناعي يعدلها</summary><ActionForm action={act.rewriteItem} submit="عدّل" className="stack"><Id p={p} id={i.id} /><label>التعديل المطلوب<textarea name="instructions" rows={3} required defaultValue={i.client_note} /></label></ActionForm></details>
        <details><summary>عدّلها بإيدك</summary>
          {/* The key refills the fields after an AI rewrite. */}
          <ActionForm key={job?.id} action={act.saveItem} submit="احفظ" className="stack"><Id p={p} id={i.id} />
            <label>العنوان<input name="title" required defaultValue={i.title} /></label>
            <label>يوم النشر<input name="scheduled_on" type="date" required defaultValue={i.scheduled_on} /></label>
            <label>المنصة<select name="platform" defaultValue={i.platform}>{PLATFORMS.map((x) => <option key={x}>{x}</option>)}</select></label>
            <label>النوع<select name="format" defaultValue={i.format}>{FORMATS.map((x) => <option key={x}>{x}</option>)}</select></label>
            <label>المحور<input name="pillar" defaultValue={i.pillar} /></label>
            <label>الهوك<textarea name="hook" rows={2} defaultValue={i.hook} /></label>
            <label>السكريبت<textarea name="script" rows={8} defaultValue={i.script} /></label>
            <label>الكابشن<textarea name="caption" rows={5} defaultValue={i.caption} /></label>
            <label>الهاشتاجات<input name="hashtags" defaultValue={i.hashtags.join(" ")} /></label>
            <label>توجيه التنفيذ<textarea name="design_brief" rows={3} defaultValue={i.design_brief} /></label>
            <label className="check"><input type="checkbox" name="needs_shoot" defaultChecked={i.needs_shoot} /> محتاج تصوير</label>
            <label>اللقطات، كل لقطة في سطر<textarea name="shot_list" rows={4} defaultValue={i.shot_list.join("\n")} /></label>
          </ActionForm></details>
      </>}
      {i.status === "approved" && <>
        <ActionForm action={act.saveAsset} submit="احفظ اللينك" tone="quiet" className="stack"><Id p={p} id={i.id} /><label>لينك الملف النهائي (Drive أو Canva)<input name="url" dir="ltr" required defaultValue={i.asset_url} /></label></ActionForm>
        {i.asset_url && <ActionForm action={act.publishItem} submit="علّم إنها اتنشرت" ask="القطعة دي اتنشرت فعلا على حساب العميل؟"><Id p={p} id={i.id} /></ActionForm>}
      </>}
    </details>
  );
}

async function Shoots({ p }: { p: Project }) {
  const [shoots, waiting, items] = await Promise.all([rows<Shoot>("select * from shoots where project_id = $1 order by starts_at desc", [p.id]), itemsToShoot(p.id), getItems(p.id)]);
  return (
    <>
      {waiting.length > 0 && <section><h2>محتاجين جلسة تصوير</h2>
        <ul>{waiting.map((i) => <li key={i.id}><b>{i.title}</b>: {i.shot_list.join("، ")}</li>)}</ul>
        <ActionForm action={act.proposeShoot} submit="اقترح الميعاد على العميل" className="stack narrow"><Id p={p} />
          <label>الميعاد، بتوقيت القاهرة<input name="starts_at" type="datetime-local" required /></label>
          <label>المكان<input name="location" required maxLength={500} defaultValue={p.brief.location ?? ""} /></label>
          <label>العميل يجهز إيه<textarea name="notes" rows={3} maxLength={2000} /></label>
        </ActionForm></section>}
      {!waiting.length && !shoots.length && <Empty title="مفيش تصوير مطلوب"><p>لما العميل يعتمد محتوى محتاج تصوير هيظهر هنا.</p></Empty>}
      {shoots.map((s) => (
        <section className="shoot" key={s.id}><div className="title"><h2>{showDateTime(s.starts_at)}</h2><Tag status={s.status} /></div>
          <p><b>المكان:</b> {s.location}</p>{s.notes && <p><b>العميل يجهز:</b> {s.notes}</p>}
          <h3>هنصور</h3><ul>{items.filter((i) => i.shoot_id === s.id).map((i) => <li key={i.id}><b>{i.title}</b>: {i.shot_list.join("، ")}</li>)}</ul>
          {s.client_note && <p className="notice"><b>العميل طلب:</b> {s.client_note}</p>}
          {s.status === "confirmed" && <ActionForm action={act.finishShoot} submit="خلصنا التصوير"><Id p={p} id={s.id} /></ActionForm>}
          {s.status !== "done" && <details open={s.status === "change_requested"}><summary>غيّر الميعاد</summary><ActionForm action={act.moveShoot} submit="ابعت الميعاد الجديد" className="stack narrow"><Id p={p} id={s.id} /><label>الميعاد الجديد، بتوقيت القاهرة<input name="starts_at" type="datetime-local" required /></label></ActionForm></details>}
        </section>))}
    </>
  );
}
