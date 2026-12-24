import type { Metadata } from "next";
import { ActionForm } from "@/components/forms";
import { PackageForm } from "@/components/package-form";
import { counts, money, PERIODS, sessions } from "@/lib/count";
import { rows } from "@/lib/db";
import { levelOf } from "@/lib/levels";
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
          {list.length ? <ul className="channels">{list.map((x) => <li key={x.id}><span><b>{x.name}، {money(x.price, x.currency)} {PERIODS[x.period]}</b><small>المستوى {x.level}: {levelOf(x.level)!.name}. {counts(x)}، {sessions(x.shoots_per_month)}</small></span>
            <ActionForm action={removePackage} submit="شيلها" tone="danger" ask="تشيل الباقة من الموقع؟ المشتركين الحاليين مش هيتأثروا."><input type="hidden" name="id" value={x.id} /></ActionForm></li>)}</ul> : <p className="sub">لسه مفيش.</p>}
          <h2>العميل يدفع إزاي</h2>
          <ActionForm action={savePaymentInfo} submit="احفظ" className="stack"><label>بيظهر للعميل مع الباقات<textarea name="payment_info" rows={4} maxLength={2000} defaultValue={s.payment_info} placeholder={"مثلا: حوّل على إنستاباي أو محفظة رقم ...\nوبعد التحويل اكتب رقم العملية تحت."} /></label></ActionForm>
        </section>
        <section><h2>ضيف باقة</h2>
          <PackageForm action={addPackage} /></section>
      </div>
    </>
  );
}
