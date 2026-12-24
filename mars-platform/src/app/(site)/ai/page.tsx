import type { Metadata } from "next";
import Link from "next/link";
import { AiDemo } from "@/components/site-forms";
import { counts, money, PERIODS, reelsCount } from "@/lib/count";
import { LEVELS } from "@/lib/levels";
import { getUser } from "@/lib/session";
import { getPrices } from "@/lib/site";

export const metadata: Metadata = { title: "اشتراك الذكاء الاصطناعي", description: "خطة تسويق 90 يوم وسكريبتات وتصميمات كل شهر بسعر ثابت، والتصوير والمونتاج بحجز منفصل." };
const STEPS = [["احكي عن نشاطك", "الذكاء الاصطناعي يسألك زي أول جلسة مع وكالة: أسعارك، مبيعاتك، عملاءك، منافسينك."], ["اشترك واستلم خطتك", "خطة 90 يوم أسبوع بأسبوع، بتتكتب أول ما الدفع يتأكد."],
  ["راجع المحتوى", "سكريبتات وتصميمات بهويتك، ومعاها الكابشن والهاشتاجات. تعتمد أو تطلب تعديل."], ["صوّر بطريقتك", "كل سكريبت مكتوب عشان تصوره بموبايلك. أو احجز فريق مارس."], ["ننشر في الميعاد", "النشر على حساباتك في المواعيد، بصلاحية شريك."]];
const FAQ = [["إيه الفرق بينه وبين خدمات مارس العادية؟", "في الاشتراك الذكاء الاصطناعي بيكتب الخطة والمحتوى بسعر ثابت. في الخدمات فريق مارس بيشتغل معاك على عرض متفصّل، وفيها اللي الاشتراك ما بيعملوش زي المواقع والسيستم."],
  ["الذكاء الاصطناعي هيشتغل على حساباتي لوحده؟", "لا. هو اللي بيكتب الخطة والمحتوى وبينفذ تعديلاتك، بس مفيش قطعة بتتنفذ من غير موافقتك."], ["محتاجين باسورد صفحاتي؟", "لا. بتدينا صلاحية شريك من إعدادات المنصة، وتقدر تلغيها في أي وقت."],
  ["لو المحتوى ما عجبنيش؟", "اكتب ملاحظتك على القطعة نفسها، وترجعلك معدلة للمراجعة."], ["بدفع إمتى؟", "الحساب وجلسة التعارف مجانا. بعدها تختار باقتك، والخطة تبدأ تتكتب أول ما الدفع يتأكد."]];

export default async function Page() {
  const [user, { packages, packs }] = await Promise.all([getUser(), getPrices()]);
  const start = <Link className="btn primary big" href={user ? "/app" : "/signup"}>{user ? "افتح حسابك" : "ابدأ جلسة التعارف"}</Link>;
  const alone = packs[0] && packs[0].price / packs[0].reels;
  return (
    <>
      <section className="dark head pair">
        <div><h1><span>محتوى الشهر كله،</span> <span>بسعر اشتراك</span></h1><p>الذكاء الاصطناعي بيسمعك، ويكتب خطة 90 يوم وسكريبتاتها وتصميماتها، ويرد عليك طول الطريق. ولو محتاج تصوير، فريق مارس ينزل لك.</p>{start}</div><AiDemo /></section>
      <section className="band"><h2>الاشتراك بيمشي إزاي</h2><ol className="steps five">{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>
      <section className="band paper"><h2>اختار حسب مرحلتك</h2>
        <ul className="plans">{LEVELS.map((l) => { const p = packages.find((x) => x.level === l.level); return (
          <li key={l.level}><h3>{l.name}</h3><p>{l.goal}.</p>{p && <p className="price"><b>{money(p.price, p.currency)}</b> {PERIODS[p.period]}</p>}
            <p className="per">{counts(p ?? { posts_per_month: l.reels + l.designs, reels_per_month: l.reels, shoots_per_month: l.shoots })} في الشهر</p>
            <ul>{l.focus.map((f) => <li key={f}>{f}</li>)}</ul><p className="for">مناسب ليك لو {l.fit}.</p></li>); })}</ul></section>
      {packs.length > 0 && <section className="band split"><div><h2>التصوير والمونتاج وقت ما تحتاجهم</h2><p className="lead">فريق مارس ينزل يصور السكريبتات اللي اعتمدتها ويسلمها ممنتجة. بتحجز من حسابك بعد الاشتراك.</p></div>
        <dl className="packs">{packs.map((x) => { const save = x.currency === packs[0]!.currency ? Math.round(alone! * x.reels - x.price) : 0; return <div key={x.id}><dt>{reelsCount(x.reels)}</dt><dd><b>{money(x.price, x.currency)}</b>{save > 0 && <span>بتوفّر {money(save, x.currency)}</span>}</dd></div>; })}</dl></section>}
      <section className="band paper split"><div><h2>دي قطعة محتوى واحدة</h2><p className="lead">كل قطعة بتوصلك كاملة: اللي هيتقال، واللي هيتكتب، واللي هيتصور. ده مثال توضيحي لكافيه.</p></div>
        <div className="piece-card"><h3>ليه قهوتنا بتتأخر دقيقتين</h3>
          <h4>الهوك</h4><p>&quot;لو مستعجل، القهوة دي مش ليك.&quot;</p>
          <h4>السكريبت</h4><p>لقطة قريبة على المطحنة. الباريستا: &quot;بنطحن البن بعد ما تطلب، مش قبل.&quot; قطع على الصب البطيء، والعداد على الشاشة بيعد لحد دقيقتين.</p>
          <h4>الكابشن</h4><p>دقيقتين زيادة، وطعم تاني خالص. تحب قهوتك إزاي؟</p>
          <h4>اللقطات</h4><p>المطحنة من قريب، إيد الباريستا وهي بتصب، أول رشفة.</p></div></section>
      <section className="band split"><h2>أسئلة بتتسأل</h2><div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
      <section className="inset"><div className="manifesto"><div><h2>جلسة التعارف مجانا</h2><p>احكي عن نشاطك الأول، وبعدها قرر.</p><Link className="btn ink big" href={user ? "/app" : "/signup"}>{user ? "افتح حسابك" : "ابدأ دلوقتي"}</Link></div></div></section>
    </>
  );
}
