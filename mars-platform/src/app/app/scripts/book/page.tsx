import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, KeepFresh } from "@/components/forms";
import { Empty } from "@/components/ui";
import { money, reelsCount } from "@/lib/count";
import { rows } from "@/lib/db";
import { requireClient } from "@/lib/session";
import type { ShootPack } from "@/lib/types";
import { getFilming, getSettings } from "@/lib/workflow";
import { bookShoot } from "../../actions";

export const metadata: Metadata = { title: "احجز تصوير" };
export default async function Page() {
  const { project: p } = await requireClient();
  const [packs, filming, { payment_info }] = await Promise.all([rows<ShootPack>("select * from shoot_packs where active order by currency, reels"), getFilming(p.id), getSettings()]);
  const top = <><p className="back"><Link href="/app/scripts">كل السكريبتات</Link></p><h1>احجز تصوير</h1></>;
  if (p.status !== "active") return <>{top}<Empty title="اشترك الأول"><p>التصوير بيتحجز على سكريبتاتك، ودي بتتكتب بعد الاشتراك.</p><Link className="btn primary" href="/app/subscribe">افتح الاشتراك</Link></Empty></>;
  if (filming.pending) return <>{top}<KeepFresh /><Empty title="بنأكد الدفع"><p>وصلنا حجز {reelsCount(filming.pending.reels)} بقيمة {money(filming.pending.price, filming.pending.currency)}. أول ما نتأكد من التحويل هنبعتلك ميعاد التصوير.</p></Empty></>;
  if (!packs.length || !payment_info) return <>{top}<Empty title="الحجز هيفتح قريب"><p>لو محتاج تصوير دلوقتي، كلمنا.</p><Link className="btn primary" href="/app/chat">كلمنا</Link></Empty></>;
  // The dearest price per reel in the same currency is what the bigger packs save against.
  const saving = (x: ShootPack) => Math.round(Math.max(...packs.filter((y) => y.currency === x.currency).map((y) => y.price / y.reels)) * x.reels - x.price);
  return (
    <>
      {top}
      <p className="sub">فريق مارس ينزل يصور عندك ويعمل المونتاج. بنصور سكريبتاتك المعتمدة بترتيب مواعيد نشرها.</p>
      {filming.last === "rejected" && <p className="notice error">ما لقيناش تحويل آخر حجز. راجع رقم العملية وابعته تاني، أو <Link href="/app/chat">كلمنا</Link>.</p>}
      <ActionForm action={bookShoot} submit="حوّلت المبلغ" className="stack">
        <fieldset className="packages"><legend>عايز تصور كام ريل؟</legend>
          {packs.map((x, i) => <label key={x.id}><input type="radio" name="pack" value={x.id} required defaultChecked={i === 0} />
            <span>{saving(x) > 0 && <em className="tag good">بتوفر {money(saving(x), x.currency)}</em>}<b>{reelsCount(x.reels)}</b><strong>{money(x.price, x.currency)}</strong><small>{money(Math.round(x.price / x.reels), x.currency)} للريل، تصوير ومونتاج</small></span></label>)}
        </fieldset>
        <div className="notice"><h2>ادفع إزاي</h2><p className="pre">{payment_info}</p></div>
        <div className="stack narrow"><label>رقم العملية، أو الرقم اللي حولت منه<input name="reference" dir="ltr" required maxLength={200} /></label></div>
      </ActionForm>
    </>
  );
}
