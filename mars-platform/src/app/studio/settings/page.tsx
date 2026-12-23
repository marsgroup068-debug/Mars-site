import type { Metadata } from "next";
import { ChangePassword } from "@/components/auth-forms";
import { ActionForm } from "@/components/forms";
import { requireAdmin } from "@/lib/session";
import { getSettings } from "@/lib/workflow";
import { saveSettings } from "../actions";

export const metadata: Metadata = { title: "طريقة الشغل" };
export default async function Page() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <>
      <h1>طريقة شغل مارس</h1>
      <p className="sub">اللي تكتبه هنا بيمشي عليه الذكاء الاصطناعي في الأسئلة والخطط والمحتوى مع كل العملاء.</p>
      <ActionForm action={saveSettings} submit="احفظ" className="stack">
        <label>أسئلتك للعميل الجديد، أسس الخطة، أسلوب السكريبت والكابشن، والممنوعات<textarea name="playbook" rows={18} maxLength={30000} defaultValue={s.playbook}
          placeholder={"مثلا:\nأول شهر دايما تعريف وثقة، ومفيش عروض أسعار.\nكل ريل لا يزيد عن 30 ثانية.\nبسأل العميل عن أكتر سؤال بيسمعه من الزباين."} /></label>
        <label>رقم نشاط مارس على Meta<input name="meta_business_id" dir="ltr" inputMode="numeric" defaultValue={s.meta_business_id} /><small>بيظهر للعميل في خطوات الصلاحية</small></label>
      </ActionForm>
      <h2>كلمة المرور</h2><ChangePassword />
    </>
  );
}
