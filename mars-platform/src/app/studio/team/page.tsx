import type { Metadata } from "next";
import { ActionForm } from "@/components/forms";
import { Empty } from "@/components/ui";
import { requireAdmin } from "@/lib/session";
import { getTeam, JOBS, type Job } from "@/lib/team";
import { addMember, removeMember, resetMemberPassword, setJobs } from "../actions";

export const metadata: Metadata = { title: "الفريق" };
const Jobs = ({ has = [] }: { has?: Job[] }) => (
  <fieldset><legend>بيشتغل إيه</legend>{Object.entries(JOBS).map(([key, j]) => (
    <label className="check" key={key}><input type="checkbox" name="jobs" value={key} defaultChecked={has.includes(key as Job)} /><span><b>{j.name}</b><small>{j.sees}</small></span></label>))}</fieldset>);

export default async function Page() {
  await requireAdmin();
  const team = await getTeam();
  return (
    <>
      <h1>الفريق</h1>
      <p className="sub">كل واحد بيدخل بحسابه ويشوف شغله بس. الأسعار، وتأكيد الفلوس، والمفتاح، وصور الموقع، والصفحة دي ليك إنت لوحدك.</p>
      <div className="two">
        <section><h2>فريقك</h2>
          {team.length ? <div className="items">{team.map((m) => { const id = <input type="hidden" name="id" value={m.id} />; return (
            <details key={m.id}><summary className="person"><span className="what"><b>{m.name}</b><small><bdi>{m.email}</bdi></small></span><span className="tag good">{m.jobs.map((j) => JOBS[j].name).join(" و")}</span></summary>
              <ActionForm key={m.jobs.join()} action={setJobs} submit="احفظ الصلاحيات" className="stack">{id}<Jobs has={m.jobs} /></ActionForm>
              <ActionForm action={resetMemberPassword} submit="اعمل كلمة مرور مؤقتة" tone="quiet" ask={`كلمة مرور ${m.name} الحالية هتقف وهيخرج من كل أجهزته. تكمل؟`}>{id}</ActionForm>
              <ActionForm action={removeMember} submit="شيله من الفريق" tone="danger" ask={`تشيل ${m.name} من الفريق؟ حسابه هيتمسح ومش هيقدر يدخل.`}>{id}</ActionForm>
            </details>); })}</div> : <Empty title="لسه مفيش حد"><p>ضيف أول واحد من فريقك، وهيظهر هنا.</p></Empty>}
        </section>
        <section><h2>ضيف حد</h2>
          <ActionForm action={addMember} submit="ضيفه للفريق" className="stack">
            <label>الاسم<input name="name" required maxLength={100} autoComplete="off" /></label>
            <label>الإيميل<input name="email" type="email" dir="ltr" required maxLength={200} autoComplete="off" /></label>
            <Jobs />
          </ActionForm>
          <p className="hint">هيظهرلك كلمة مرور مؤقتة تبعتهاله. يدخل بيها من صفحة الدخول العادية، ويغيرها من &quot;حسابي&quot;.</p>
        </section>
      </div>
    </>
  );
}
