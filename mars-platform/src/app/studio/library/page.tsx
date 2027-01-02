import type { Metadata } from "next";
import { ActionForm } from "@/components/forms";
import { LookShelf } from "@/components/look-fields";
import { rows } from "@/lib/db";
import { requireArea } from "@/lib/session";
import type { Resource } from "@/lib/types";
import { addResource, removeResource } from "../actions";

export const metadata: Metadata = { title: "القوالب والموارد" };
export default async function Page() {
  await requireArea("library");
  const [list, clients] = await Promise.all([
    rows<Resource & { client: string | null }>(`select r.*, coalesce(p.brief->>'business_name', u.name) as client from resources r
      left join projects p on p.id = r.project_id left join "user" u on u.id = p.owner_id order by r.created_at desc`),
    rows<{ id: string; name: string }>(`select p.id, coalesce(p.brief->>'business_name', u.name) as name from projects p join "user" u on u.id = p.owner_id where u.role = 'client' order by 2`)]);
  return (
    <>
      <h1>القوالب والموارد</h1>
      <section><h2>قوالب المنصة</h2><p className="sub">الذكاء الاصطناعي بيختار منها القالب المناسب لكل بوست، ويرسمه بألوان العميل ولوجوه. الألوان هنا للتوضيح بس.</p><LookShelf brand={{ name: "اسم العميل", colors: ["#7a1f3d", "#e9b44c"], photos: [] }} /></section>
      <h2>قوالب وموارد الفريق</h2>
      <p className="sub">الذكاء الاصطناعي بيقرا الاسم والوصف وبيكتب توجيه التنفيذ على أساسهم. مش بيفتح الملف نفسه، فخلي الوصف واضح.</p>
      <div className="two">
        <section>{([["design", "قوالب التصميم"], ["editing", "موارد المونتاج"]] as const).map(([kind, label]) => {
          const some = list.filter((r) => r.kind === kind);
          return <div key={kind}><h3>{label}</h3>{some.length ? <ul className="channels">{some.map((r) => (
            <li key={r.id}><span><a href={r.url} target="_blank" rel="noopener noreferrer"><b>{r.title}</b></a><small>{r.client ? `لـ ${r.client}` : "لكل العملاء"}{r.notes && `، ${r.notes}`}</small></span>
              <ActionForm action={removeResource} submit="امسح" tone="danger" ask="تمسح المورد ده من المكتبة؟"><input type="hidden" name="id" value={r.id} /></ActionForm></li>))}</ul> : <p className="sub">لسه مفيش.</p>}</div>;
        })}</section>
        <section><h3>ضيف مورد</h3>
          <ActionForm action={addResource} submit="ضيف" className="stack">
            <label>النوع<select name="kind"><option value="design">قالب تصميم</option><option value="editing">مورد مونتاج</option></select></label>
            <label>الاسم<input name="title" required maxLength={200} /></label>
            <label>اللينك (Canva أو Drive أو Figma)<input name="url" dir="ltr" required maxLength={2000} /></label>
            <label>الوصف: بيستخدم في إيه، وفيه مكان لكام كلمة<textarea name="notes" rows={3} maxLength={1000} /></label>
            <label>لمين<select name="project"><option value="">كل العملاء</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          </ActionForm></section>
      </div>
    </>
  );
}
