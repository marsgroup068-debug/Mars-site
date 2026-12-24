import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, KeepFresh } from "@/components/forms";
import { Empty } from "@/components/ui";
import { counts, money, PERIODS, sessions } from "@/lib/count";
import { one, rows } from "@/lib/db";
import { levelOf } from "@/lib/levels";
import { requireClient } from "@/lib/session";
import type { Package } from "@/lib/types";
import { getSettings, pendingPayment } from "@/lib/workflow";
import { pay } from "../actions";

export const metadata: Metadata = { title: "الاشتراك" };
export default async function Page() {
  const { project: p } = await requireClient();
  const [packages, pending, { payment_info }, last] = await Promise.all([rows<Package>("select * from packages where active order by level, price"), pendingPayment(p.id), getSettings(),
    one<{ status: string }>("select status from payments where project_id = $1 order by created_at desc limit 1", [p.id])]);
  const top = <h1>الاشتراك</h1>;
  if (p.status === "active") return <>{top}<Empty title={p.package_name || "اشتراكك مفعل"}><p>المستوى {p.level}: {levelOf(p.level)!.goal}.</p><p>{counts(p)} في الشهر، {sessions(p.shoots_per_month)}.</p><Link className="btn primary" href="/app/plan">افتح خطتك</Link></Empty></>;
  if (p.status === "paused") return <>{top}<Empty title="اشتراكك متوقف"><p>كلم مدير حسابك وهنرجعه.</p><Link className="btn primary" href="/app/chat">كلم مدير حسابك</Link></Empty></>;
  if (pending) return <>{top}<KeepFresh /><Empty title="بنأكد الدفع"><p>وصلنا طلبك لباقة {pending.package_name} بقيمة {money(pending.amount, pending.currency)}. أول ما نتأكد من التحويل، خطتك هتبدأ تتكتب لوحدها.</p></Empty></>;
  if (!packages.length || !payment_info) return <>{top}<Empty title="الباقات هتنزل قريب"><p>فريق مارس هيتواصل معاك على إيميلك بالتفاصيل.</p></Empty></>;
  const best = Math.max(0, packages.findIndex((x) => x.level === p.suggested_level));
  return (
    <>
      {top}
      <p className="sub">خطة الـ 90 يوم بتبدأ تتكتب أول ما الدفع يتأكد.</p>
      {last?.status === "rejected" && <p className="notice error">ما لقيناش التحويل اللي بعته. راجع رقم العملية وابعته تاني، أو <Link href="/app/chat">كلم مدير حسابك</Link>.</p>}
      {!p.brief_completed_at && <p className="notice">كمل <Link href="/app/interview">ملف نشاطك</Link> الأول، وبعدها تقدر تشترك.</p>}
      <ActionForm action={pay} submit="حوّلت المبلغ" className="stack">
        <fieldset className="packages"><legend>اختار الباقة</legend>
          {packages.map((x, i) => <label key={x.id}><input type="radio" name="package" value={x.id} required defaultChecked={i === best} />
            <span>{x.level === p.suggested_level && <em className="tag good">الأنسب لمرحلتك</em>}<b>{x.name}</b><span>{levelOf(x.level)!.goal}</span><strong>{money(x.price, x.currency)}</strong><small>{PERIODS[x.period]}</small>{x.description && <span>{x.description}</span>}
              <span>{counts(x)} في الشهر</span><span>{sessions(x.shoots_per_month)}</span>
              <small>مناسب ليك لو {levelOf(x.level)!.fit}</small></span></label>)}
        </fieldset>
        <div className="notice"><h2>ادفع إزاي</h2><p className="pre">{payment_info}</p></div>
        <div className="stack narrow">
          <label>رقم موبايلك<input name="phone" type="tel" dir="ltr" autoComplete="tel" required maxLength={30} /></label>
          <label>رقم العملية، أو الرقم اللي حولت منه<input name="reference" dir="ltr" required maxLength={200} /></label>
        </div>
      </ActionForm>
    </>
  );
}
