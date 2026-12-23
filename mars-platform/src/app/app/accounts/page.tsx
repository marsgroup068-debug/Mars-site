import type { Metadata } from "next";
import { ActionForm } from "@/components/forms";
import { Tag } from "@/components/ui";
import { rows } from "@/lib/db";
import { PLATFORMS } from "@/lib/schemas";
import { requireClient } from "@/lib/session";
import type { Channel } from "@/lib/types";
import { getSettings } from "@/lib/workflow";
import { addChannel, grantChannel, removeChannel } from "../actions";

export const metadata: Metadata = { title: "الحسابات" };
export default async function Page() {
  const { project: p } = await requireClient();
  const [channels, { meta_business_id }] = await Promise.all([rows<Channel>("select * from channels where project_id = $1 order by created_at", [p.id]), getSettings()]);
  return (
    <>
      <h1>حسابات السوشيال ميديا</h1>
      <p className="sub">بنشتغل بصلاحية شريك، فالحساب يفضل ملكك وتقدر تلغي الصلاحية في أي وقت. مش بنحتاج باسورد أبدا.</p>
      {channels.length > 0 && <ul className="channels">{channels.map((c) => (
        <li key={c.id}><span><b dir="ltr">{c.platform}</b><a href={c.url} target="_blank" rel="noopener noreferrer" dir="ltr">{c.url}</a></span><Tag status={c.access} client />
          <div className="row">
            {c.access === "none" && <ActionForm action={grantChannel} submit="ادّيتكم الصلاحية" tone="quiet"><input type="hidden" name="id" value={c.id} /></ActionForm>}
            <ActionForm action={removeChannel} submit="امسح" tone="danger" ask="تمسح الحساب من القايمة؟"><input type="hidden" name="id" value={c.id} /></ActionForm>
          </div></li>))}</ul>}
      <h2>ضيف حساب</h2>
      <ActionForm action={addChannel} submit="ضيف" className="stack narrow">
        <label>المنصة<select name="platform">{PLATFORMS.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>لينك الصفحة<input name="url" dir="ltr" inputMode="url" required maxLength={2000} placeholder="instagram.com/yourpage" /></label>
      </ActionForm>
      <h2>إزاي تدي الصلاحية لفيسبوك وإنستجرام</h2>
      {meta_business_id ? <ol className="howto">
        <li>افتح إعدادات النشاط التجاري في Meta Business Suite.</li>
        <li>من قسم الشركاء، اختار إنك تضيف شريك يوصل لأصولك.</li>
        <li>حط رقم نشاط مارس: <b dir="ltr">{meta_business_id}</b></li>
        <li>اختار الصفحة وحساب إنستجرام وحساب الإعلانات، وفعّل صلاحيات المحتوى والإعلانات والتحليلات.</li>
        <li>ارجع هنا واضغط &quot;ادّيتكم الصلاحية&quot;.</li>
      </ol> : <p>ضيف لينكات حساباتك دلوقتي، وفريق مارس هيبعتلك خطوات الصلاحية.</p>}
    </>
  );
}
