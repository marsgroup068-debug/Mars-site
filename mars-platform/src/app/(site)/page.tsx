import Link from "next/link";
import { Mark3D } from "@/components/motion";
import { Book, Consult, Mark, Scrub, ServiceRail } from "@/components/site";
import { AiDemo, Diagnose } from "@/components/site-forms";
import { money } from "@/lib/count";
import { BRANDS } from "@/lib/services";
import { getPrices } from "@/lib/site";

const STEPS = [["نستمع", "نفهم نموذج عملك، ومصدر أرباحك، وما يعيق نموك."], ["نوصي", "نحدد ما تحتاجه وما لا تحتاجه، ونوضح السبب."],
  ["نتفق", "عرض مكتوب يحدد نطاق العمل والمدة والتكلفة."], ["ننفّذ ونقيس", "مواعيد ملزمة، وتقارير واضحة، وتطوير مبني على النتائج."]];
const FIGURES = [["18", "علامة تجارية عملنا معها"], ["13", "مجالًا، من الأزياء إلى المحاماة"], ["8", "تخصصات تحت إدارة واحدة"], ["4", "سنوات من الخبرة"]];
/** One moving row of logos. The second copy fills the gap as the first leaves, and is hidden from screen readers. */
const Row = ({ list, back }: { list: readonly (readonly [string, string, string])[]; back?: boolean }) => (
  <div className="roll" data-back={back || undefined}>{[0, 1].map((copy) => <ul key={copy} aria-hidden={copy > 0}>{list.map(([file, name, field]) => <li key={file}><img src={`/brands/${file}.webp`} alt={copy ? "" : `${name}، ${field}`} width={360} height={360} /></li>)}</ul>)}</div>
);

export default async function Home() {
  const { packages: [first] } = await getPrices();
  return (
    <>
      <section className="dark pin" data-pin><div className="pinned-view"><Mark3D />
        <div className="intro-copy"><h1><span>تسويق يُفصَّل</span> <span>على مقاس أعمالك</span></h1>
          <p>استراتيجية، ومحتوى، وإنتاج، وإعلانات، ومنصات رقمية. فريق واحد يقود حضور علامتك من الفكرة إلى النتيجة.</p>
          <div className="row"><Book /><Link className="btn ghost big" href="/services">استكشف خدماتنا</Link></div></div>
        <Scrub text="ثمانية تخصصات تعمل كفريق واحد، تحت إدارة واحدة، ولهدف واحد: أن تنمو أعمالك." /></div>
      </section>

      <section className="proof"><h2>علامات منحتنا ثقتها</h2><Row list={BRANDS.slice(0, 8)} /><Row list={BRANDS.slice(8)} back />
        <dl className="figures">{FIGURES.map(([n, t]) => <div key={t}><dt>{t}</dt><dd data-count>{n}</dd></div>)}</dl></section>

      <section className="paper show" data-rail><div className="hold"><header><h2>منظومة متكاملة لنمو علامتك</h2><p>اختر خدمة واحدة، أو اترك لنا إدارة المنظومة كاملة.</p></header><ServiceRail /></div></section>

      <section className="band"><h2>من أين نبدأ؟</h2><p className="lead">اختر الوصف الأقرب إلى وضعك الحالي، لتطّلع على توصيتنا الأولية.</p><Diagnose /></section>

      <section className="inset"><div className="manifesto"><Mark /><div><h2>خدماتنا لا تُباع في باقات جاهزة</h2>
        <p>الباقة الجاهزة أُعدّت قبل أن يعرفك أحد. تدفع فيها مقابل ما لن تستخدمه، وتفتقد ما كان سيصنع الفارق.</p>
        <ul className="crossed" aria-hidden><li>الباقة الفضية</li><li>الباقة الذهبية</li><li>الباقة البلاتينية</li></ul>
        <strong>نقدّم ما يحتاجه عملك. لا أكثر، ولا أقل.</strong></div></div></section>

      <section className="band"><h2>منهجية واضحة منذ اللقاء الأول</h2><ol className="steps">{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>

      <section className="dark chief" id="founder"><img src="/founder.webp" alt="المهندس مارتن فريد، المؤسس والرئيس التنفيذي" width={1204} height={1190} loading="lazy" />
        <div><p className="role">المؤسس والرئيس التنفيذي</p><h2>المهندس مارتن فريد</h2>
          <blockquote>كل عمل يستحق ما يحتاجه فعلًا، ولا شيء سوى ذلك.</blockquote>
          <p>مهندس ورائد أعمال، أسّس Mars Business Solutions على مبدأ واحد: الفهم قبل التنفيذ. وبخبرة أربع سنوات في المجال، يلتقي بنفسه أصحاب الأعمال في جلستهم الاستشارية الأولى.</p>
          <Link className="btn ghost big" href="/founder">تعرّف على المؤسس</Link></div></section>

      <section className="band paper split" id="ai"><div><h2>خبرة التسويق، باشتراك شهري</h2>
        <p className="lead">حل ذكي للميزانيات المحدودة{first && <>، يبدأ من <b>{money(first.price, first.currency)}</b></>}، يدرس فيه الذكاء الاصطناعي نشاطك، ويضع خطة 90 يومًا بسيناريوهاتها وتصاميمها، ويبقى الاعتماد النهائي لك.</p>
        <Link className="btn primary big" href="/ai">اكتشف الاشتراك</Link></div>
        <AiDemo />
        <div className="compare"><table><thead><tr><td /><th scope="col">خدمات مخصصة</th><th scope="col">اشتراك الذكاء الاصطناعي</th></tr></thead><tbody>
          <tr><th scope="row">التنفيذ</th><td>فريق مارس</td><td>الذكاء الاصطناعي</td></tr>
          <tr><th scope="row">التكلفة</th><td>عرض مكتوب وفق احتياجك</td><td>اشتراك ثابت</td></tr>
          <tr><th scope="row">التصوير والمونتاج</th><td>ضمن العرض عند الحاجة</td><td>بهاتفك، أو بحجز فريقنا</td></tr>
          <tr><th scope="row">نقطة البداية</th><td>جلسة مع المؤسس</td><td>عبر الموقع في أي وقت</td></tr>
          <tr><th scope="row">الأنسب لـ</th><td>الإعلانات والمواقع والأنظمة والإدارة الكاملة</td><td>الأعمال الناشئة التي تحتاج محتوى منتظمًا</td></tr></tbody></table></div></section>

      <Consult />
    </>
  );
}
