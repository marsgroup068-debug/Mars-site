import type { Metadata } from "next";
import { ChangePassword } from "@/components/auth-forms";
import { ActionForm } from "@/components/forms";
import { hasSavedKey } from "@/lib/ai";
import { requireAdmin } from "@/lib/session";
import { getSettings } from "@/lib/workflow";
import { removeAiKey, saveAiKey, saveSettings } from "../actions";

export const metadata: Metadata = { title: "طريقة الشغل" };
export default async function Page() {
  await requireAdmin();
  const [s, connected] = await Promise.all([getSettings(), hasSavedKey()]);
  return (
    <>
      <h1>طريقة شغل مارس</h1>
      <p className="sub">اللي تكتبه هنا بيمشي عليه الذكاء الاصطناعي في الأسئلة والخطط والمحتوى مع كل العملاء.</p>
      <ActionForm action={saveSettings} submit="احفظ" className="stack">
        <label>أسئلتك للعميل الجديد، أسس الخطة، أسلوب السكريبت والكابشن، والممنوعات<textarea name="playbook" rows={18} maxLength={30000} defaultValue={s.playbook}
          placeholder={"مثلا:\nأول شهر دايما تعريف وثقة، ومفيش عروض أسعار.\nكل ريل لا يزيد عن 30 ثانية.\nبسأل العميل عن أكتر سؤال بيسمعه من الزباين."} /></label>
        <label>رقم نشاط مارس على Meta<input name="meta_business_id" dir="ltr" inputMode="numeric" defaultValue={s.meta_business_id} /><small>بيظهر للعميل في خطوات الصلاحية</small></label>
        <label className="check"><input type="checkbox" name="team_review" defaultChecked={s.team_review} /> راجع الخطة والمحتوى بنفسي قبل ما يوصلوا للعميل</label>
        <p className="hint">لو مش متعلمة، الذكاء الاصطناعي بيبعت للعميل على طول وبينفذ تعديلاته، وبيرجعلك بعد 3 تعديلات على نفس الحاجة.</p>
      </ActionForm>
      <h2>مفتاح Claude</h2>
      <p className="sub">{connected ? "متوصل، والردود من الذكاء الاصطناعي الحقيقي." : "لسه مش متوصل."} المفتاح بيتخزن مشفر ومش بيظهر تاني.</p>
      <ActionForm key={String(connected)} action={saveAiKey} submit={connected ? "غيّر المفتاح" : "وصّل المفتاح"} className="stack narrow">
        <label>المفتاح<input name="ai_key" type="password" dir="ltr" autoComplete="off" required maxLength={300} placeholder="sk-ant-..." /></label>
      </ActionForm>
      {connected && <ActionForm action={removeAiKey} submit="امسح المفتاح" tone="danger" ask="تمسح المفتاح؟ الذكاء الاصطناعي هيقف." />}
      <h2>كلمة المرور</h2><ChangePassword />
    </>
  );
}
