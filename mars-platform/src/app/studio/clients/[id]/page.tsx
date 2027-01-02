import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandKit } from "@/components/brand-kit";
import type { BrandLook } from "@/components/draw";
import { LEVELS, levelOf } from "@/lib/levels";
import { BriefFields } from "@/components/brief-fields";
import { ScriptFields } from "@/components/script-view";
import { ActionForm } from "@/components/forms";
import { Empty, ItemBody, ItemHead, lookOf, StrategyView, Tag, Working } from "@/components/ui";
import { one, rows } from "@/lib/db";
import { showDateTime } from "@/lib/dates";
import { BRIEF_FIELDS, FORMATS, isFilm, PLATFORMS } from "@/lib/schemas";
import { requireTeam } from "@/lib/session";
import { can, type Area, type Member } from "@/lib/team";
import type { Channel, Item, Job, Project, Resource, Shoot } from "@/lib/types";
import { money, pieces, reelsCount } from "@/lib/count";
import { getFilming, getItems, getMedia, pendingPayment, getMessages, getProject, itemsToShoot, latestJobs, latestStrategy, missingFields } from "@/lib/workflow";
import * as act from "../../actions";

export const metadata: Metadata = { title: "ملف عميل" };
const TABS = [["overview", "الملف والاشتراك", "clientInfo"], ["plan", "الخطة", "plan"], ["content", "المحتوى", "pieces"], ["brand", "الهوية والصور", "brand"], ["shoots", "التصوير", "shoots"]] as const satisfies [string, string, Area][];

export default async function Page({ params, searchParams }: PageProps<"/studio/clients/[id]">) {
  const me = await requireTeam(), tabs = TABS.filter(([, , area]) => can(me, area));
  const p = await getProject((await params).id);
  if (!p) notFound();
  const wanted = (await searchParams).tab;
  const tab = (tabs.find(([k]) => k === wanted) ?? tabs[0])?.[0];
  const [owner, jobs] = await Promise.all([one<{ name: string; email: string }>(`select name, email from "user" where id = $1`, [p.owner_id]), latestJobs(p.id)]);
  return (
    <>
      <p className="back"><Link href="/studio">كل العملاء</Link></p>
      <div className="title"><h1>{p.brief.business_name || owner!.name}</h1><Tag status={p.status} /></div>
      <p className="sub">{owner!.name}{can(me, "clientEdit") && <>، <bdi>{owner!.email}</bdi></>}</p>
      <nav className="tabs" aria-label="أقسام العميل">{tabs.map(([k, label]) => <Link key={k} href={`?tab=${k}`} aria-current={k === tab ? "page" : undefined}>{label}</Link>)}</nav>
      {tab === "overview" && <Overview p={p} me={me} />}
      {tab === "plan" && <Plan p={p} jobs={jobs} />}
      {tab === "content" && <Content p={p} me={me} jobs={jobs} only={(await searchParams).only} />}
      {tab === "brand" && <BrandKit media={await getMedia(p.id)} colors={p.colors} add={act.addMedia} remove={act.removeMedia} save={act.saveColors} project={p.id} />}
      {tab === "shoots" && <Shoots p={p} me={me} />}
    </>
  );
}
const Id = ({ p, id }: { p: Project; id?: string }) => <><input type="hidden" name="project" value={p.id} />{id && <input type="hidden" name="id" value={id} />}</>;

async function Overview({ p, me }: { p: Project; me: Member }) {
  const edit = can(me, "clientEdit"), boss = me.role === "admin";
  const [messages, support, payment, requests, channels, usage] = await Promise.all([getMessages(p.id), getMessages(p.id, "support"), pendingPayment(p.id),
    rows<{ id: string; note: string }>("select id, note from team_requests where project_id = $1 and not done order by created_at", [p.id]), rows<Channel>("select * from channels where project_id = $1 order by created_at", [p.id]),
    one<{ input: number; output: number }>("select coalesce(sum(input_tokens), 0)::int as input, coalesce(sum(output_tokens), 0)::int as output from ai_usage where project_id = $1", [p.id])]);
  const missing = missingFields(p.brief);
  return (
    <div className="two">
      <section>
        <h2>ملف النشاط</h2>
        <p className="sub">{p.brief_completed_at ? "العميل اعتمده." : missing.length ? `ناقص: ${missing.map((f) => f.label).join("، ")}.` : "الأساسيات كاملة، والعميل لسه ما اعتمدش."}</p>
        {!edit && <dl className="brief">{BRIEF_FIELDS.filter((f) => p.brief[f.key]).map((f) => <div key={f.key}><dt>{f.label}</dt><dd>{p.brief[f.key]}</dd></div>)}</dl>}
        {edit && <ActionForm action={act.saveBrief} submit="احفظ الملف" className="stack"><Id p={p} />
          <BriefFields brief={p.brief} />
          {!p.brief_completed_at && <label className="check"><input type="checkbox" name="complete" /> اعتمد الملف بدل العميل</label>}
        </ActionForm>}
        {edit && p.brief_completed_at && <><p className="hint">{missing.length ? `فيه ${missing.length} من الأسئلة الأساسية العميل لسه ما جاوبش عليها.` : "كل الأسئلة الأساسية متجاوبة."} لو فتحت الملف، العميل يكمل الأسئلة ويعتمده، والخطة تتكتب من جديد لوحدها.</p>
          <ActionForm action={act.reopenBrief} submit="افتح الأسئلة للعميل تاني" tone="quiet" ask="تفتح ملف النشاط للعميل؟ الخطة الحالية هتفضل ظاهرة لحد ما يعتمده."><Id p={p} /></ActionForm></>}
      </section>
      <section>
        {edit && payment && <div className="notice"><h2>دفعة مستنية تأكيد</h2>
          <p><b>{payment.package_name}</b>، {money(payment.amount, payment.currency)}<br />موبايل: <bdi>{payment.phone}</bdi><br />رقم العملية: <bdi>{payment.reference}</bdi></p>
          <p>{boss ? "أول ما تأكد، الاشتراك يتفعل والخطة تتكتب لوحدها." : "المدير بيأكد إن الفلوس وصلت، وبعدها الاشتراك يتفعل."}</p>
          {boss && <div className="row"><ActionForm action={act.confirmPayment} submit="الفلوس وصلت" ask="اتأكدت إن المبلغ وصل فعلا؟"><Id p={p} id={payment.id} /></ActionForm>
            <ActionForm action={act.rejectPayment} submit="ما وصلتش" tone="danger" ask="ترفض الدفعة؟ العميل هيقدر يبعت تاني."><Id p={p} id={payment.id} /></ActionForm></div>}</div>}
        {edit && requests.map((r) => <div className="notice" key={r.id}><p><b>العميل محتاج:</b> {r.note}</p><ActionForm action={act.closeRequest} submit="خلصت" tone="quiet"><Id p={p} id={r.id} /></ActionForm></div>)}
        <h2>الاشتراك</h2>
        {!boss && <p>{p.package_name || "لسه ما اختارش باقة"}{p.status !== "lead" && `، المستوى ${p.level}، ${p.reels_per_month} ريل و${p.posts_per_month - p.reels_per_month} تصميم في الشهر`}</p>}
        {boss && <ActionForm action={act.saveSubscription} submit="احفظ الاشتراك" className="stack"><Id p={p} />
          <label>الحالة<select name="status" defaultValue={p.status}><option value="lead">لسه ما اشتركش</option><option value="active">مشترك</option><option value="paused">متوقف</option></select></label>
          <label>اسم الباقة<input name="package_name" defaultValue={p.package_name} maxLength={100} /></label>
          <label>المستوى<select name="level" defaultValue={p.level}>{LEVELS.map((l) => <option key={l.level} value={l.level}>{l.level}: {l.name}</option>)}</select>{p.suggested_level && <small>من كلام العميل، الأنسب له المستوى {p.suggested_level}: {levelOf(p.suggested_level)!.name}</small>}</label>
          <label>الريلز في الشهر<input name="reels" type="number" min={0} max={60} required defaultValue={p.reels_per_month} /></label>
          <label>التصميمات في الشهر<input name="designs" type="number" min={0} max={60} required defaultValue={p.posts_per_month - p.reels_per_month} /></label>
          <label>جلسات التصوير في الشهر<input name="shoots_per_month" type="number" min={0} max={12} required defaultValue={p.shoots_per_month} /></label>
          <label>أول يوم نشر<input name="starts_on" type="date" defaultValue={p.starts_on ?? ""} /><small>لو فاضي، هيبدأ بعد أسبوع من تجهيز المحتوى</small></label>
        </ActionForm>}
        <h2>الحسابات</h2>
        {channels.length ? <ul className="channels">{channels.map((c) => <li key={c.id}><span><b dir="ltr">{c.platform}</b><a href={c.url} target="_blank" rel="noopener noreferrer" dir="ltr">{c.url}</a></span><Tag status={c.access} />
          {edit && <ActionForm action={act.verifyChannel} submit={c.access === "verified" ? "الصلاحية اتلغت" : "الصلاحية وصلت"} tone="quiet"><Id p={p} id={c.id} />{c.access !== "verified" && <input type="hidden" name="ok" value="1" />}</ActionForm>}</li>)}</ul>
          : <p className="sub">العميل لسه ما ضافش حسابات.</p>}
        <h2>جلسة التعارف</h2>
        {messages.length ? <details><summary>اقرا المحادثة</summary><div className="lines">{messages.map((m) => <p key={m.id} className={m.role === "user" ? "me" : "them"}>{m.content}</p>)}</div></details> : <p className="sub">لسه ما بدأتش.</p>}
        {edit && support.length > 0 && <details><summary>محادثة مدير الحساب</summary><div className="lines">{support.map((m) => <p key={m.id} className={m.role === "user" ? "me" : "them"}>{m.content}</p>)}</div></details>}
        {boss && <><h2>الدعم</h2>
        <ActionForm action={act.resetPassword} submit="اعمل كلمة مرور مؤقتة" tone="quiet" ask="كلمة مرور العميل الحالية هتقف وهيخرج من كل أجهزته. تكمل؟"><Id p={p} /></ActionForm>
        <p className="hint">استهلاك الذكاء الاصطناعي: {(usage!.input / 1000).toFixed(1)} ألف توكن داخل، {(usage!.output / 1000).toFixed(1)} ألف خارج.</p></>}
      </section>
    </div>
  );
}

const PLAN_LABELS: Record<string, string> = {
  headline: "العنوان", summary: "الملخص", stats: "حقائق", value: "القيمة", label: "الوصف", decision: "القرار الاستراتيجي", avoid: "مش هننافس على", own: "هنمتلك", market: "السوق", numbers: "أرقام", source: "المصدر", truths: "حقائق السوق", fact: "الحقيقة", meaning: "معناها",
  seasons: "المواسم", rows: "صف", date: "التاريخ", occasion: "المناسبة", opportunity: "الفرصة", diagnosis: "التشخيص", have: "الموجود", missing: "الناقص", competitors: "المنافسين", followers: "المتابعين", heritage: "من إمتى", branches: "الفروع", website: "الموقع", prices: "الأسعار", service: "خدمة مميزة", engagement: "التفاعل", note: "ملاحظة",
  map: "خريطة التموضع", x_low: "المحور الأفقي: أقل", x_high: "المحور الأفقي: أعلى", y_low: "المحور الرأسي: أقل", y_high: "المحور الرأسي: أعلى", points: "نقطة", x: "أفقي (0 لـ 100)", y: "رأسي (0 لـ 100)", white_space: "المساحة الفاضية", rivals: "المنافسين بالتفصيل", cards: "كارت", strengths: "نقط القوة", gaps: "الثغرات", answer: "الرد", gap: "الثغرة", use: "الاستخدام",
  errc: "المحيط الأزرق", eliminate: "نلغي", reduce: "نقلّل", raise: "نزوّد", create: "نخلق", swot: "SWOT", weaknesses: "نقط الضعف", opportunities: "الفرص", threats: "التهديدات", tows: "من التحليل للخطوة", so: "قوة × فرصة", wo: "ضعف × فرصة", st: "قوة × تهديد", wt: "ضعف × تهديد", science: "الأساس العلمي", framework: "الإطار", sources: "المصادر", title: "العنوان", url: "اللينك",
  positioning: "التموضع", word: "الكلمة", statement: "الجملة", promise: "الوعد", proofs: "أسباب التصديق", tone: "أسلوب الكلام", personas: "الشخصيات", name: "الاسم", age: "السن", job: "الشغل", goal: "الهدف", pain: "الألم", channel: "القناة", message: "الرسالة", idea: "الفكرة", slogan: "السلوجان", line: "الشرح", chapters: "فصل", text: "النص",
  phases: "المراحل", from_week: "من أسبوع", to_week: "لأسبوع", focus: "التركيز", goals: "الأهداف", metric: "المقياس", target: "المستهدف", sales: "المبيعات المتوقعة", scenarios: "سيناريو", orders: "طلبات الأونلاين", order_value: "متوسط الطلب", visits: "زيارات الفرع", visit_rate: "نسبة الشراء من الزوار %", visit_value: "متوسط شراء الزائر", basis: "بنينا الرقم على", months: "شهر", online: "نصيب الأونلاين %",
  investment: "الاستثمار", ads: "الإعلانات", amount: "المبلغ", one_time: "تكلفة مرة واحدة", item: "البند", cost: "التكلفة", included: "داخل", excluded: "مش داخل", assumptions: "محتاج تأكيد", groups: "مجموعة", items: "بند", topic: "البند", detail: "التفاصيل", content: "المحتوى", mix: "النوع", count: "العدد", rule: "قاعدة الإنتاج", pillars: "محاور المحتوى", percent: "النسبة %", purpose: "الغرض", examples: "أمثلة", channels: "القنوات", role: "دورها", reels: "أفكار الريلز", hook: "الهوك",
  weeks: "الأسابيع", split: "توزيع المنصات", platform: "المنصة", stages: "مرحلة", audience: "الجمهور", creative: "الإعلان", funnel: "توزيع الشهر", see: "See %", think: "Think %", do: "Do %", influencers: "المؤثرين", type: "مين", task: "المهمة", offer: "العرض", whatsapp: "رسايل الواتساب", day: "اليوم", measurement: "القياس", risks: "المخاطر", risk: "الخطر", next_steps: "الخطوات الجاية", shoots: "التصوير", sessions: "عدد الجلسات", reason: "السبب",
  objectives: "الأهداف", audiences: "الجمهور", segment: "الشريحة", need: "محتاج إيه", month_1: "الشهر 1", month_2: "الشهر 2", month_3: "الشهر 3", theme: "العنوان", campaign: "الحملة",
};
// Set by the site, or tied to a fixed list: shown in the deck but not typed over.
const FIXED_KEYS = new Set(["level", "start", "currency", "fee", "demo", "kind", "month", "week", "stage", "format"]);
function PlanFields({ value, path = "", label = "" }: { value: unknown; path?: string; label?: string }) {
  if (typeof value === "number") return <label>{label}<input name={path} type="number" min={0} step={1} required defaultValue={value} /></label>;
  if (typeof value === "string") return /^channels\.\d+\.platform$/.test(path) ? <p dir="ltr"><b>{value}</b></p> : <label>{label}<textarea name={path} rows={2} defaultValue={value} /></label>;
  const entries = Array.isArray(value) ? value.map((v, i) => [String(i), v, `${label} ${i + 1}`] as const)
    : Object.entries(value as object).filter(([k]) => !FIXED_KEYS.has(k)).map(([k, v]) => [k, v, PLAN_LABELS[k] ?? k] as const);
  const inner = entries.map(([k, v, l]) => <PlanFields key={k} value={v} path={path ? `${path}.${k}` : k} label={l} />);
  if (!label) return inner;
  // The top sections fold, because a full plan has hundreds of fields.
  return path.includes(".") ? <fieldset><legend>{label}</legend>{inner}</fieldset> : <details><summary>{label}</summary><div className="stack">{inner}</div></details>;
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
        <StrategyView row={s} project={p} />
        {!busy && s.status !== "approved" && <details><summary>خلي الذكاء الاصطناعي يعدلها</summary>
          <ActionForm action={act.generatePlan} submit="اكتب نسخة جديدة" className="stack"><Id p={p} /><label>التعديلات المطلوبة<textarea name="instructions" rows={4} required defaultValue={s.client_note} /></label></ActionForm></details>}
        {open && !busy && <details><summary>عدّلها بإيدك</summary><ActionForm key={s.id} action={act.savePlan} submit="احفظ التعديل" className="stack"><Id p={p} id={s.id} /><PlanFields value={s.data} /></ActionForm></details>}
      </>}
    </>
  );
}

async function Content({ p, me, jobs, only }: { p: Project; me: Member; jobs: Job[]; only?: string | string[] }) {
  const [media, items, s, resources] = await Promise.all([getMedia(p.id), getItems(p.id), latestStrategy(p.id), rows<Resource>("select * from resources where project_id is null or project_id = $1 order by kind, title", [p.id])]);
  const busy = jobs.some((j) => j.kind === "content" && j.status === "running");
  const next = [1, 2, 3].find((m) => !items.some((i) => i.month === m));
  const write = can(me, "pieceEdit"), drafts = items.filter((i) => i.status === "draft").length;
  return (
    <>
      <Working jobs={jobs} kind="content" label="بنكتب محتوى الشهر" />
      {s?.status !== "approved" ? <Empty title="لسه بدري على المحتوى"><p>المحتوى بيبدأ لوحده أول ما العميل يعتمد الخطة.</p></Empty> : write && !busy && <div className="toolbar">
        {drafts > 0 && <ActionForm action={act.sendContent} submit={`ابعت ${pieces(drafts)} للعميل`} ask="راجعت القطع كلها؟ هتوصل للعميل دلوقتي."><Id p={p} /></ActionForm>}
        {next && <ActionForm action={act.generateContent} submit={`جهز محتوى الشهر ${next}`} tone={drafts ? "quiet" : "primary"}><Id p={p} /><input type="hidden" name="month" value={next} /></ActionForm>}
      </div>}
      {resources.length > 0 && items.length > 0 && <details><summary>القوالب والموارد ({resources.length})</summary><ul>{resources.map((r) => <li key={r.id}><a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a> {r.notes}</li>)}</ul></details>}
      {items.length > 0 && <nav className="chips" aria-label="النوع">{[["", "الكل"], ["posts", "البوستات"], ["scripts", "السكريبتات"]].map(([k, label]) => <Link key={k} href={`?tab=content${k && `&only=${k}`}`} aria-current={(only ?? "") === k ? "true" : undefined}>{label}</Link>)}</nav>}
      {[1, 2, 3].map((m) => {
        const list = items.filter((i) => i.month === m && (only === "scripts" ? isFilm(i.format) : only === "posts" ? !isFilm(i.format) : true));
        return list.length > 0 && <section key={m}><h2>الشهر {m}</h2><div className="items">{list.map((i) => <Piece key={i.id} p={p} write={write} i={i} brand={lookOf(p, media)} job={jobs.find((j) => j.lock_key === `rewrite:${i.id}`)} />)}</div></section>;
      })}
    </>
  );
}
function Piece({ p, write, i, brand, job }: { p: Project; write: boolean; i: Item; brand: BrandLook; job?: Job }) {
  const open = i.status === "draft" || i.status === "changes_requested";
  const busy = job?.status === "running";
  return (
    <details><ItemHead item={i} /><ItemBody item={i} brand={brand} />
      {i.client_note && <p className="notice"><b>العميل طلب:</b> {i.client_note}</p>}
      {job && open && <Working jobs={[job]} kind="rewrite" label="بنعدّل القطعة" />}
      {!write && open && !busy && !isFilm(i.format) && <details><summary>عدّل التصميم</summary>
        <ActionForm key={job?.id} action={act.saveDesign} submit="احفظ التصميم" className="stack"><Id p={p} id={i.id} /><DesignFields design={i.design} brand={brand} /></ActionForm></details>}
      {write && open && !busy && <>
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
            {isFilm(i.format) ? <fieldset><legend>السكريبت</legend><ScriptFields item={i} /></fieldset> : <label>الهوك<textarea name="hook" rows={2} defaultValue={i.hook} /></label>}
            <label>الكابشن<textarea name="caption" rows={5} defaultValue={i.caption} /></label>
            <label>الهاشتاجات<input name="hashtags" defaultValue={i.hashtags.join(" ")} /></label>
            <DesignFields design={i.design} brand={brand} />
            <label>توجيه المونتاج<textarea name="design_brief" rows={3} defaultValue={i.design_brief} /></label>
            <label className="check"><input type="checkbox" name="needs_shoot" defaultChecked={i.needs_shoot} /> محتاج تصوير</label>
            <label>اللقطات، كل لقطة في سطر<textarea name="shot_list" rows={4} defaultValue={i.shot_list.join("\n")} /></label>
          </ActionForm></details>
      </>}
      {i.status === "approved" && <>
        <ActionForm action={act.saveAsset} submit="احفظ اللينك" tone="quiet" className="stack"><Id p={p} id={i.id} /><label>{i.design && i.format !== "ريل" ? "لو عملت نسخة تانية بره الموقع، حط لينكها" : "لينك الفيديو النهائي (Drive)"}<input name="url" dir="ltr" required defaultValue={i.asset_url} /></label></ActionForm>
        {write && (i.asset_url || (i.design && i.format !== "ريل" && i.format !== "ستوري")) && <ActionForm action={act.publishItem} submit="علّم إنها اتنشرت" ask="القطعة دي اتنشرت فعلا على حساب العميل؟"><Id p={p} id={i.id} /></ActionForm>}
      </>}
    </details>
  );
}

/** The words on the design. An empty slide at the end adds one, and clearing a slide removes it. */
function DesignFields({ design: d, brand }: { design: Item["design"]; brand: BrandLook }) {
  const slides = [...(d?.slides ?? []), { big: "", title: "", lines: [] }].slice(0, 12);
  return (
    <fieldset><legend>التصميم</legend>
      <label>الخلفية<select name="style" defaultValue={d?.style ?? "color"}><option value="color">لون البراند</option><option value="light">فاتحة</option><option value="dark">غامقة</option></select></label>
      <label>الصورة<select name="photo" defaultValue={d?.photo ?? ""}><option value="">من غير صورة</option>{brand.photos.map((x) => <option key={x.id} value={x.id}>{x.note || "صورة من غير وصف"}</option>)}</select></label>
      {slides.map((s, i) => <fieldset key={i}><legend>{i === slides.length - 1 && i > 0 ? "شريحة زيادة (اختياري)" : `شريحة ${i + 1}`}</legend>
        <label>رقم أو كلمة كبيرة<input name={`slide.${i}.big`} defaultValue={s.big} maxLength={30} /></label>
        <label>العنوان<input name={`slide.${i}.title`} defaultValue={s.title} maxLength={200} /></label>
        <label>السطور، كل سطر لوحده<textarea name={`slide.${i}.lines`} rows={2} defaultValue={s.lines.join("\n")} /></label></fieldset>)}
      <label>زرار آخر شريحة<input name="cta" defaultValue={d?.cta} maxLength={60} /></label>
    </fieldset>
  );
}

async function Shoots({ p, me }: { p: Project; me: Member }) {
  const [shoots, waiting, items, filming] = await Promise.all([rows<Shoot>("select * from shoots where project_id = $1 order by starts_at desc", [p.id]), itemsToShoot(p.id), getItems(p.id), getFilming(p.id)]);
  return (
    <>
      {filming.pending && <div className="notice"><h2>حجز تصوير مستني تأكيد</h2><p><b>{reelsCount(filming.pending.reels)}</b>، {money(filming.pending.price, filming.pending.currency)}<br />رقم العملية: <bdi>{filming.pending.reference}</bdi></p>
        {me.role !== "admin" ? <p>المدير بيأكد إن الفلوس وصلت.</p> : <div className="row"><ActionForm action={act.answerBooking} submit="فلوس التصوير وصلت" ask="اتأكدت إن المبلغ وصل فعلا؟"><Id p={p} id={filming.pending.id} /><input type="hidden" name="arrived" value="yes" /></ActionForm>
          <ActionForm action={act.answerBooking} submit="ما وصلتش" tone="danger" ask="ترفض الحجز؟ العميل هيقدر يبعت تاني."><Id p={p} id={filming.pending.id} /></ActionForm></div>}</div>}
      {filming.left > 0 && <p className="notice">مدفوع {reelsCount(filming.left)} كمان، ومستنيين العميل يعتمد سكريبتاتهم.</p>}
      {waiting.length > 0 && <section><h2>محتاجين جلسة تصوير</h2>
        <ul>{waiting.map((i) => <li key={i.id}><b>{i.title}</b>: {i.shot_list.join("، ")}</li>)}</ul>
        <ActionForm action={act.proposeShoot} submit="اقترح الميعاد على العميل" className="stack narrow"><Id p={p} />
          <label>الميعاد، بتوقيت القاهرة<input name="starts_at" type="datetime-local" required /></label>
          <label>المكان<input name="location" required maxLength={500} defaultValue={p.brief.location ?? ""} /></label>
          <label>العميل يجهز إيه<textarea name="notes" rows={3} maxLength={2000} /></label>
        </ActionForm></section>}
      {!waiting.length && !shoots.length && !filming.pending && !filming.left && <Empty title="مفيش تصوير مطلوب"><p>لما العميل يحجز تصوير هيظهر هنا.</p></Empty>}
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
