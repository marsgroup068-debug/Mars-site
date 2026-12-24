"use client";
import { useState } from "react";
import type { Action } from "@/lib/actions";
import { LEVELS } from "@/lib/levels";
import { ActionForm } from "./forms";

/** Picking a level fills in its suggested name and counts. Everything stays editable. */
export function PackageForm({ action }: { action: Action }) {
  const [level, setLevel] = useState(1), l = LEVELS.find((x) => x.level === level)!;
  return (
    <ActionForm action={action} submit="ضيف الباقة" className="stack">
      <label>المستوى<select name="level" value={level} onChange={(e) => setLevel(Number(e.target.value))}>{LEVELS.map((x) => <option key={x.level} value={x.level}>{x.level}: {x.name}</option>)}</select><small>{l.goal}. بيظهر للعميل: مناسب ليك لو {l.fit}</small></label>
      <div className="stack flush" key={level}>
        <label>الاسم<input name="name" required maxLength={100} defaultValue={`باقة ${l.name}`} /></label>
        <label>الريلز في الشهر<input name="reels" type="number" min={0} max={60} required defaultValue={l.reels} /></label>
        <label>التصميمات في الشهر<input name="designs" type="number" min={0} max={60} required defaultValue={l.designs} /></label>
        <label>أقصى عدد جلسات تصوير في الشهر<input name="shoots_per_month" type="number" min={0} max={12} required defaultValue={l.shoots} /><small>صفر يعني الاشتراك من غير تصوير ومونتاج، والعميل يحجزهم من باقات التصوير</small></label>
      </div>
      <label>السعر<input name="price" type="number" min={1} required /></label>
      <label>العملة<select name="currency"><option value="EGP">جنيه مصري</option><option value="SAR">ريال سعودي</option><option value="AED">درهم إماراتي</option><option value="USD">دولار</option></select></label>
      <label>السعر ده<select name="period"><option value="quarter">عن الـ 90 يوم كلهم</option><option value="month">كل شهر</option></select></label>
      <label>وصف قصير (اختياري)<textarea name="description" rows={2} maxLength={500} /></label>
    </ActionForm>
  );
}
