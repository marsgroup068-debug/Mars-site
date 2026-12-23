import type { Metadata } from "next";
import { ActionForm } from "@/components/forms";
import { money, PERIODS } from "@/lib/count";
import { rows } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import type { Package } from "@/lib/types";
import { getSettings } from "@/lib/workflow";
import { addPackage, removePackage, savePaymentInfo } from "../actions";

export const metadata: Metadata = { title: "الباقات والدفع" };
export default async function Page() {
  await requireAdmin();
  const [list, s] = await Promise.all([rows<Package>("select * from packages where active order by price"), getSettings()]);
  return (
    <>
      <h1>الباقات والدفع</h1>
      {(!list.length || !s.payment_info) && <p className="notice">العميل مش هيقدر يشترك لحد ما تضيف باقة واحدة على الأقل وتكتب طريقة الدفع.</p>}
      <div className="two">
        <section><h2>الباقات المتاحة</h2>
          {list.length ? <ul className="channels">{list.map((x) => <li key={x.id}><span><b>{x.name}، {money(x.price, x.currency)} {PERIODS[x.period]}</b><small>{x.posts_per_month} قطعة ولحد {x.shoots_per_month} جلسة تصوير في الشهر</small></span>
            <ActionForm action={removePackage} submit="شيلها" tone="danger" ask="تشيل الباقة من الموقع؟ المشتركين الحاليين مش هيتأثروا."><input type="hidden" name="id" value={x.id} /></ActionForm></li>)}</ul> : <p className="sub">لسه مفيش.</p>}
          <h2>العميل يدفع إزاي</h2>
          <ActionForm action={savePaymentInfo} submit="احفظ" className="stack"><label>بيظهر للعميل مع الباقات<textarea name="payment_info" rows={4} maxLength={2000} defaultValue={s.payment_info} placeholder={"مثلا: حوّل على إنستاباي أو محفظة رقم ...\nوبعد التحويل اكتب رقم العملية تحت."} /></label></ActionForm>
        </section>
        <section><h2>ضيف باقة</h2>
          <ActionForm action={addPackage} submit="ضيف الباقة" className="stack">
            <label>الاسم<input name="name" required maxLength={100} /></label>
            <label>السعر<input name="price" type="number" min={1} required /></label>
            <label>العملة<select name="currency"><option value="EGP">جنيه مصري</option><option value="SAR">ريال سعودي</option><option value="AED">درهم إماراتي</option><option value="USD">دولار</option></select></label>
            <label>السعر ده<select name="period"><option value="quarter">عن الـ 90 يوم كلهم</option><option value="month">كل شهر</option></select></label>
            <label>قطع المحتوى في الشهر<input name="posts_per_month" type="number" min={1} max={60} required defaultValue={12} /></label>
            <label>أقصى عدد جلسات تصوير في الشهر<input name="shoots_per_month" type="number" min={0} max={12} required defaultValue={1} /><small>الذكاء الاصطناعي بيحدد المطلوب فعلا جوه الحد ده</small></label>
            <label>وصف قصير<textarea name="description" rows={2} maxLength={500} /></label>
          </ActionForm></section>
      </div>
    </>
  );
}
