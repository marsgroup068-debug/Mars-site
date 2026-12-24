import type { Metadata } from "next";
import Link from "next/link";
import { AiDemo } from "@/components/site-forms";
import { money } from "@/lib/count";
import { LEVELS } from "@/lib/levels";
import { getUser } from "@/lib/session";
import { getPrices } from "@/lib/site";

export const metadata: Metadata = { title: "اشتراك الذكاء الاصطناعي", description: "خطة تسويقية لتسعين يومًا وسيناريوهات وتصاميم شهرية بسعر ثابت، مع إمكانية حجز التصوير والمونتاج." };
const STEPS = [["عرّفنا بنشاطك", "يحاورك الذكاء الاصطناعي كما في الجلسة الأولى مع وكالة: أسعارك ومبيعاتك وعملاؤك ومنافسوك."], ["استلم خطتك", "خطة 90 يومًا مفصلة أسبوعيًا، يبدأ إعدادها فور تأكيد الدفع."],
  ["راجع واعتمد", "سيناريوهات وتصاميم بهويتك، مع النصوص والوسوم. تعتمدها أو تطلب تعديلها."], ["صوّر بطريقتك", "كل سيناريو مكتوب ليناسب التصوير بهاتفك، أو احجز فريق مارس."], ["انشر في الموعد", "يتولى فريقنا النشر على حساباتك في التوقيت المتفق عليه، بصلاحية شريك."]];
const FAQ = [["ما الفرق بين الاشتراك وخدمات مارس المخصصة؟", "في الاشتراك يتولى الذكاء الاصطناعي إعداد الخطة والمحتوى بسعر ثابت. أما الخدمات المخصصة فينفذها فريق مارس وفق عرض يناسب احتياجك، وتشمل ما لا يغطيه الاشتراك، مثل المواقع وأنظمة الإدارة."],
  ["هل يُنشر شيء من دون موافقتي؟", "لا. يكتب الذكاء الاصطناعي الخطة والمحتوى وينفذ تعديلاتك، ولا تُنفذ أي مادة قبل اعتمادك لها."], ["هل تحتاجون إلى كلمة مرور حساباتي؟", "لا. تمنحنا صلاحية شريك من إعدادات المنصة، ويمكنك إلغاؤها في أي وقت."],
  ["ماذا لو لم يناسبني المحتوى؟", "اكتب ملاحظتك على المادة نفسها، وتعود إليك معدّلة للمراجعة."], ["متى يبدأ الدفع؟", "إنشاء الحساب وجلسة التعارف مجانيان. بعدها تختار اشتراكك، ويبدأ إعداد الخطة فور تأكيد الدفع."]];
/** How each stage is presented to visitors. The numbers come from the live package. */
const STAGES = [
  { level: 1, name: "التأسيس", goal: "حضور ثابت يعرّف السوق بعلامتك", focus: ["محتوى تعريفي منتظم", "مظهر يعزز الثقة", "إعلانات اختبارية لفهم المشتري"], fit: "للأعمال الجديدة، أو التي لم تسوّق بانتظام من قبل" },
  { level: 2, name: "النمو", goal: "مبيعات أعلى وعملاء يعودون", focus: ["إعلانات بتجارب عملاء حقيقية", "استعادة من سأل ولم يشترِ", "متابعة العملاء بعد الشراء"], fit: "للأعمال القائمة منذ ستة أشهر أو أكثر" },
  { level: 3, name: "التوسع", goal: "نمو سريع بأرقام محسوبة", focus: ["محتوى أكثر كثافة على كل المنصات", "ثلاث افتتاحيات لكل فيديو لاختيار الأقوى", "الوصول إلى مناطق وشرائح جديدة"], fit: "للأعمال ذات المبيعات المستقرة الساعية إلى أسواق جديدة" },
];
const many = (n: number, few: string, lots: string) => `${n} ${n <= 10 ? few : lots}`;
const TERMS = { month: "شهريًا", quarter: "لكل 90 يومًا" };

export default async function Page() {
  const [user, { packages, packs }] = await Promise.all([getUser(), getPrices()]);
  const start = <Link className="btn primary big" href={user ? "/app" : "/signup"}>{user ? "انتقل إلى حسابك" : "ابدأ مجانًا"}</Link>;
  const alone = packs[0] && packs[0].price / packs[0].reels;
  return (
    <>
      <section className="dark head pair">
        <div><h1><span>قسم تسويق كامل،</span> <span>باشتراك واحد</span></h1><p>ذكاء اصطناعي يفهم نشاطك، ويضع خطة 90 يومًا بسيناريوهاتها وتصاميمها، ويجيب عن أسئلتك طوال الطريق. وفريق مارس جاهز للتصوير متى احتجت إليه.</p>{start}</div><AiDemo /></section>
      <section className="band"><h2>من التعارف إلى النشر</h2><ol className="steps five">{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>
      <section className="band paper"><h2>اشتراك يناسب مرحلتك</h2>
        <ul className="plans">{STAGES.map((l) => { const p = packages.find((x) => x.level === l.level), base = LEVELS.find((x) => x.level === l.level)!, reels = p?.reels_per_month ?? base.reels, designs = p ? p.posts_per_month - p.reels_per_month : base.designs; return (
          <li key={l.level}><h3>{l.name}</h3><p>{l.goal}.</p>{p && <p className="price"><b>{money(p.price, p.currency)}</b> {TERMS[p.period]}</p>}
            <p className="per">{[reels && many(reels, "سيناريوهات", "سيناريو"), designs && many(designs, "تصاميم", "تصميمًا")].filter(Boolean).join(" و")} كل شهر</p>
            <ul>{l.focus.map((f) => <li key={f}>{f}</li>)}</ul><p className="for">{l.fit}.</p></li>); })}</ul></section>
      {packs.length > 0 && <section className="band split"><div><h2>إنتاج احترافي عند الطلب</h2><p className="lead">يصوّر فريق مارس السيناريوهات التي اعتمدتها ويسلّمها جاهزة للنشر. يتاح الحجز من حسابك بعد الاشتراك.</p></div>
        <dl className="packs">{packs.map((x) => { const save = x.currency === packs[0]!.currency ? Math.round(alone! * x.reels - x.price) : 0; return <div key={x.id}><dt>{many(x.reels, "فيديوهات", "فيديو")}</dt><dd><b>{money(x.price, x.currency)}</b>{save > 0 && <span>توفير {money(save, x.currency)}</span>}</dd></div>; })}</dl></section>}
      <section className="band paper split"><div><h2>مادة مكتملة، جاهزة للتنفيذ</h2><p className="lead">تصلك كل قطعة بنصها ومشاهدها وعبارتها الإعلانية. هذا مثال توضيحي لمقهى.</p></div>
        <div className="piece-card"><h3>لماذا تتأخر قهوتنا دقيقتين؟</h3>
          <h4>الافتتاحية</h4><p>&quot;لو مستعجل، القهوة دي مش ليك.&quot;</p>
          <h4>السيناريو</h4><p>لقطة قريبة للمطحنة. الباريستا: &quot;بنطحن البن بعد ما تطلب، مش قبل.&quot; قطع إلى الصب البطيء، وعدّاد على الشاشة يصل إلى دقيقتين.</p>
          <h4>نص المنشور</h4><p>دقيقتين زيادة، وطعم تاني خالص. تحب قهوتك إزاي؟</p>
          <h4>اللقطات</h4><p>المطحنة عن قرب، ويد الباريستا أثناء الصب، والرشفة الأولى.</p></div></section>
      <section className="band split"><h2>أسئلة شائعة</h2><div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
      <section className="inset last"><div className="manifesto"><div><h2>جلسة التعارف مجانية</h2><p>عرّفنا بنشاطك أولًا، ثم اتخذ قرارك.</p><Link className="btn ink big" href={user ? "/app" : "/signup"}>{user ? "انتقل إلى حسابك" : "ابدأ الآن"}</Link></div></div></section>
    </>
  );
}
