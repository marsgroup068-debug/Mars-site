import { saveCampaign, saveClient, saveLead } from "@/actions/clients";
import { saveContent, saveShoot, saveTask } from "@/actions/work";
import type { Row } from "@/lib/db";
import { can, CAMPAIGN, CLIENT, FORMAT, GOAL, PLATFORM, PRIORITY, today, type User } from "@/lib/words";
import { Form } from "./client";
import { Options, People } from "./ui";

type Team = { id: number; name: string }[];
const Checks = ({ name, of, on }: { name: string; of: [string | number, string][]; on: (string | number)[] }) => <div className="checks">{of.map(([v, l]) => <label key={v}><input type="checkbox" name={name} value={v} defaultChecked={on.includes(v)} />{l}</label>)}</div>;
/** The chosen client, even if their contract ended and they no longer show in lists. */
const Client = ({ clients, value }: { clients: Team; value?: number | null }) => <label>العميل<select name="client_id" defaultValue={value ?? ""} required><People team={clients} empty="اختار" /></select></label>;

export const TaskForm = ({ t = {}, team, clients, me }: { t?: Row; team: Team; clients: Team; me: number }) => <Form action={saveTask} hidden={{ id: t.id }} submit={t.id ? "احفظ" : "ضيف المهمة"}>
  <label>المهمة<input name="title" defaultValue={t.title} maxLength={200} required autoFocus /></label>
  <div className="cols"><label>على مين<select name="assignee_id" defaultValue={t.id ? t.assignee_id ?? "" : me}><People team={team} /></select></label><label>التسليم<input type="date" name="due_on" defaultValue={t.due_on ?? (t.id ? "" : today())} /></label></div>
  <div className="cols"><label>العميل<select name="client_id" defaultValue={t.client_id ?? ""}>{t.client_id && !clients.some((c) => c.id === t.client_id) && <option value={t.client_id}>{t.client}</option>}<People team={clients} empty="شغل داخلي" /></select></label><label>الأولوية<select name="priority" defaultValue={t.priority ?? "normal"}><Options of={PRIORITY} /></select></label></div>
  <label>التفاصيل<textarea name="details" rows={3} defaultValue={t.details} /></label>
  <label>خطوات <i>(كل خطوة في سطر)</i><textarea name="checklist" rows={3} defaultValue={t.checklist?.map((c: { text: string }) => c.text).join("\n")} /></label>
  <label>رابط الملفات<input name="link" dir="ltr" inputMode="url" defaultValue={t.link} placeholder="drive.google.com/..." /></label>
  <label className="check"><input type="checkbox" name="needs_review" defaultChecked={t.needs_review} />لازم تتراجع قبل ما تتقفل</label></Form>;

export const ContentForm = ({ c = {}, team, clients, shoots = [] }: { c?: Row; team: Team; clients: Team; shoots?: Row[] }) => <Form action={saveContent} hidden={{ id: c.id }} submit={c.id ? "احفظ" : "ضيف المحتوى"}>
  <label>العنوان<input name="title" defaultValue={c.title} maxLength={200} required /></label>
  <div className="cols">{!c.id && <Client clients={clients} value={c.client_id} />}<label>النوع<select name="format" defaultValue={c.format ?? "reel"}><Options of={FORMAT} /></select></label></div>
  <div className="cols"><label>يوم النشر<input type="date" name="publish_on" defaultValue={c.publish_on ?? ""} /></label><label>الساعة<input type="time" name="publish_at" defaultValue={c.publish_at?.slice(0, 5) ?? ""} /></label></div>
  <div className="cols"><label>الكتابة على<select name="writer_id" defaultValue={c.writer_id ?? ""}><People team={team} /></select></label><label>التنفيذ على<select name="maker_id" defaultValue={c.maker_id ?? ""}><People team={team} /></select></label></div>
  <fieldset><legend>هينزل على</legend><Checks name="platforms" of={Object.entries(PLATFORM)} on={c.platforms ?? ["facebook", "instagram"]} /></fieldset>
  <label>الفكرة<textarea name="idea" rows={2} defaultValue={c.idea} /></label>
  <label>السكريبت<textarea name="script" rows={5} defaultValue={c.script} /></label>
  <label>الكابشن<textarea name="caption" rows={4} defaultValue={c.caption} /></label>
  {!!shoots.length && <label>يوم التصوير<select name="shoot_id" defaultValue={c.shoot_id ?? ""}><option value="">مش مربوط بتصوير</option>{shoots.map((s) => <option key={s.id} value={s.id}>{s.title}{s.on_date && ` (${s.on_date})`}</option>)}</select></label>}
  {!shoots.length && c.shoot_id && <input type="hidden" name="shoot_id" value={c.shoot_id} />}
  <div className="cols"><label>رابط الملف النهائي<input name="file_url" dir="ltr" inputMode="url" defaultValue={c.file_url} /></label><label>رابط البوست بعد النشر<input name="post_url" dir="ltr" inputMode="url" defaultValue={c.post_url} /></label></div></Form>;

export const ShootForm = ({ s = {}, team, clients }: { s?: Row; team: Team; clients: Team }) => <Form action={saveShoot} hidden={{ id: s.id }} submit={s.id ? "احفظ" : "ضيف التصوير"}>
  <label>اسم التصوير<input name="title" defaultValue={s.title} maxLength={200} required /></label>
  {!s.id && <Client clients={clients} value={s.client_id} />}
  <div className="cols"><label>اليوم<input type="date" name="on_date" defaultValue={s.on_date ?? ""} /></label><label>الساعة<input type="time" name="at_time" defaultValue={s.at_time?.slice(0, 5) ?? ""} /></label></div>
  <label>المكان<input name="location" defaultValue={s.location} maxLength={200} /></label>
  <fieldset><legend>مين رايح</legend><Checks name="crew" of={team.map((p) => [p.id, p.name])} on={s.crew ?? []} /></fieldset>
  <label>اللقطات والمعدات المطلوبة<textarea name="notes" rows={4} defaultValue={s.notes} /></label></Form>;

export function ClientForm({ c = {}, team, u }: { c?: Row; team: Team; u: User }) {
  const links = [...(c.links ?? []), ...Array(Math.max(1, 3 - (c.links?.length ?? 0))).fill({ label: "", url: "" })];
  return <Form action={saveClient} hidden={{ id: c.id }} submit={c.id ? "احفظ" : "ضيف العميل"}>
    <div className="cols"><label>اسم العميل أو البراند<input name="name" defaultValue={c.name} maxLength={200} required autoFocus /></label><label>النشاط<input name="industry" defaultValue={c.industry} placeholder="مطعم، عيادة، عقارات" /></label></div>
    <div className="cols"><label>بنتواصل مع مين<input name="contact" defaultValue={c.contact} /></label><label>الموبايل<input name="phone" dir="ltr" inputMode="tel" defaultValue={c.phone} /></label></div>
    <div className="cols"><label>مسؤول العميل<select name="manager_id" defaultValue={c.id ? c.manager_id ?? "" : u.id}><People team={team} /></select></label><label>الحالة<select name="status" defaultValue={c.status ?? "active"}><Options of={CLIENT} /></select></label></div>
    {can(u, "finance") && <div className="cols"><label>الاشتراك الشهري (ج.م)<input name="monthly_fee" inputMode="decimal" defaultValue={c.monthly_fee || ""} /></label><label>يوم الدفع في الشهر<input name="billing_day" type="number" min={1} max={28} defaultValue={c.billing_day ?? 1} required /></label></div>}
    <div className="cols"><label>بداية العقد<input type="date" name="starts_on" defaultValue={c.starts_on ?? (c.id ? "" : today())} /></label><label>نهاية العقد<input type="date" name="ends_on" defaultValue={c.ends_on ?? ""} /></label></div>
    <label>عن العميل <i>(الجمهور، أسلوب الكلام، الممنوعات)</i><textarea name="about" rows={4} defaultValue={c.about} /></label>
    <fieldset><legend>روابط الصفحات والملفات</legend>{links.map((l, i) => <div className="cols link-row" key={i}><input name="link_label" aria-label="اسم الرابط" placeholder="فيسبوك، درايف" defaultValue={l.label} /><input name="link_url" dir="ltr" aria-label="الرابط" inputMode="url" defaultValue={l.url} /></div>)}</fieldset></Form>;
}
export const LeadForm = ({ l = {}, team, me }: { l?: Row; team: Team; me: number }) => <Form action={saveLead} hidden={{ id: l.id }} submit={l.id ? "احفظ" : "ضيفه"}>
  <div className="cols"><label>الاسم<input name="name" defaultValue={l.name} required autoFocus /></label><label>اسم النشاط<input name="business" defaultValue={l.business} /></label></div>
  <div className="cols"><label>الموبايل<input name="phone" dir="ltr" inputMode="tel" defaultValue={l.phone} /></label><label>جه منين<input name="source" defaultValue={l.source} list="sources" /><datalist id="sources">{["إعلان", "ترشيح من عميل", "إنستجرام", "فيسبوك", "واتساب", "الموقع"].map((s) => <option key={s} value={s} />)}</datalist></label></div>
  <label>محتاج إيه<textarea name="wants" rows={3} maxLength={1000} defaultValue={l.wants} /></label>
  <div className="cols"><label>القيمة الشهرية المتوقعة<input name="value" inputMode="decimal" defaultValue={l.value || ""} /></label><label>المتابعة الجاية<input type="date" name="next_on" defaultValue={l.next_on ?? (l.id ? "" : today())} /></label></div>
  <label>مين بيتابعه<select name="owner_id" defaultValue={l.id ? l.owner_id ?? "" : me}><People team={team} /></select></label></Form>;
export const CampaignForm = ({ c = {}, team, clients, me }: { c?: Row; team: Team; clients: Team; me: number }) => <Form action={saveCampaign} hidden={{ id: c.id }} submit={c.id ? "احفظ" : "ضيف الحملة"}>
  <label>اسم الحملة<input name="name" defaultValue={c.name} required autoFocus /></label>
  <div className="cols"><Client clients={clients} value={c.client_id} /><label>المنصة<select name="platform" defaultValue={c.platform ?? "facebook"}><Options of={PLATFORM} /></select></label></div>
  <div className="cols"><label>الهدف<select name="goal" defaultValue={c.goal ?? "messages"}><Options of={GOAL} /></select></label><label>الميزانية (ج.م)<input name="budget" inputMode="decimal" defaultValue={c.budget || ""} /></label></div>
  <div className="cols"><label>البداية<input type="date" name="starts_on" defaultValue={c.starts_on ?? today()} required /></label><label>النهاية<input type="date" name="ends_on" defaultValue={c.ends_on ?? ""} /></label></div>
  <div className="cols"><label>المسؤول<select name="manager_id" defaultValue={c.id ? c.manager_id ?? "" : me}><People team={team} /></select></label><label>الحالة<select name="status" defaultValue={c.status ?? "active"}><Options of={CAMPAIGN} /></select></label></div>
  <label>ملاحظات<textarea name="notes" rows={3} defaultValue={c.notes} /></label></Form>;
