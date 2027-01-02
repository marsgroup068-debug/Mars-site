import type { Metadata } from "next";
import { UploadForm } from "@/components/brand-kit";
import { ActionForm } from "@/components/forms";
import { Empty } from "@/components/ui";
import { needName, SERVICES, serviceOf } from "@/lib/services";
import { requireArea } from "@/lib/session";
import { getContact, getLeads, getWorks, whatsappLink } from "@/lib/site";
import { addWork, removeLead, removeWork, saveContact, setLead } from "../actions";

export const metadata: Metadata = { title: "الموقع" };
const STATUS = { new: ["جديد", "act"], contacted: ["اتكلمنا", "wait"], closed: ["خلص", "off"] } as const;
const when = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });

export default async function Page() {
  const owner = (await requireArea("leads")).role === "admin", leads = await getLeads();
  return (
    <>
      <h1>طلبات الموقع</h1>
      {leads.length ? <div className="items">{leads.map((l) => (
        <details key={l.id}>
          <summary><span className="when">{when.format(l.created_at)}</span><span className="what"><b>{l.name}</b><small>{[needName(l.need), l.business].filter(Boolean).join("، ") || "ما حددش الخدمة"}</small></span><span className={`tag ${STATUS[l.status][1]}`}>{STATUS[l.status][0]}</span></summary>
          {l.message && <p className="pre">{l.message}</p>}
          <p className="row"><a className="btn primary" href={whatsappLink(l.phone)} target="_blank" rel="noopener noreferrer">كلمه على واتساب</a><a href={`tel:${l.phone}`} dir="ltr">{l.phone}</a></p>
          <div className="row">
            {l.status !== "contacted" && <ActionForm action={setLead} submit="اتكلمنا" tone="quiet"><input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="contacted" /></ActionForm>}
            {l.status !== "closed" && <ActionForm action={setLead} submit="خلص" tone="quiet"><input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="closed" /></ActionForm>}
            {owner && <ActionForm action={removeLead} submit="امسح" tone="danger" ask="تمسح الطلب ده نهائي؟"><input type="hidden" name="id" value={l.id} /></ActionForm>}
          </div>
        </details>))}</div> : <Empty title="لسه مفيش طلبات"><p>أي حد يملا فورم الموقع هيظهر هنا باسمه ورقمه واللي محتاجه.</p></Empty>}
      {owner && <PublicSite />}
    </>
  );
}

/** What visitors see: the owner's alone. */
async function PublicSite() {
  const [works, c] = await Promise.all([getWorks(), getContact()]);
  return (
      <div className="two">
        <section><h2>نماذج الشغل</h2><p className="sub">بتظهر في صفحة أعمالنا وفي صفحة الخدمة نفسها. حط بس الشغل اللي صاحبه موافق يتعرض.</p>
          {works.length > 0 && <ul className="photos">{works.map((w) => <li key={w.id}><img src={`/api/work/${w.id}`} alt={w.title} loading="lazy" /><small>{w.title}<br />{serviceOf(w.service)?.name}</small>
            <ActionForm action={removeWork} submit="امسح" tone="danger" ask="تشيل الشغل ده من الموقع؟"><input type="hidden" name="id" value={w.id} /></ActionForm></li>)}</ul>}
          <UploadForm action={addWork} submit="ضيف للموقع">
            <label>صورة الشغل<input name="file" type="file" accept="image/png,image/jpeg,image/webp" required /></label>
            <label>عنوان الشغل<input name="title" required maxLength={120} placeholder="مثلا: كتالوج المشروعات" /></label>
            <label>البراند<input name="brand" maxLength={80} /></label>
            <label>الخدمة<select name="service">{SERVICES.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></label>
            <label>لينك الفيديو أو الموقع لو فيه<input name="url" dir="ltr" maxLength={2000} /></label>
          </UploadForm></section>
        <section><h2>بيانات التواصل</h2><p className="sub">اللي تسيبه فاضي مش بيظهر على الموقع.</p>
          <ActionForm action={saveContact} submit="احفظ بيانات التواصل" className="stack">
            <label>رقم واتساب<input name="whatsapp" dir="ltr" inputMode="tel" defaultValue={c.whatsapp} /></label>
            <label>رقم المكالمات<input name="phone" dir="ltr" inputMode="tel" defaultValue={c.phone} /></label>
            <label>إيميل الشركة<input name="email" type="email" dir="ltr" defaultValue={c.email} /></label>
            <label>العنوان<input name="address" maxLength={300} defaultValue={c.address} /></label>
            <label>لينك فيسبوك<input name="facebook" dir="ltr" defaultValue={c.facebook} /></label>
            <label>لينك إنستجرام<input name="instagram" dir="ltr" defaultValue={c.instagram} /></label>
            <label>لينك تيك توك<input name="tiktok" dir="ltr" defaultValue={c.tiktok} /></label>
          </ActionForm></section>
      </div>
  );
}
