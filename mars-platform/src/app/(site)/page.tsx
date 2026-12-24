import Link from "next/link";
import { Mark3D } from "@/components/motion";
import { Book, Consult, Mark, ServiceCards } from "@/components/site";
import { AiDemo, Diagnose } from "@/components/site-forms";
import { money } from "@/lib/count";
import { BRANDS } from "@/lib/services";
import { getPrices } from "@/lib/site";

const STEPS = [["بنسمعك", "نقعد معاك ونعرف البيزنس بيكسب منين وواقف فين."], ["بنرشّح", "نقولك محتاج إيه ومش محتاج إيه، وليه."],
  ["بنتفق", "عرض مكتوب على مقاسك: الشغل، المدة، والتكلفة."], ["بننفّذ ونراجع", "شغل بمواعيد، وتقرير واضح، وتعديل حسب النتيجة."]];

const FIGURES = [["18", "براند اشتغلنا عليه"], ["13", "مجال مختلف، من الملابس للمحاماة"], ["8", "خدمات تحت سقف واحد"], ["4", "سنين خبرة في المجال"]];
/** One moving row of logos. The second copy fills the gap as the first leaves, and is hidden from screen readers. */
const Row = ({ list, back }: { list: readonly (readonly [string, string, string])[]; back?: boolean }) => (
  <div className="roll" data-back={back || undefined}>{[0, 1].map((copy) => <ul key={copy} aria-hidden={copy > 0}>{list.map(([file, name, field]) => <li key={file}><img src={`/brands/${file}.webp`} alt={copy ? "" : `${name}، ${field}`} width={360} height={360} /></li>)}</ul>)}</div>
);

export default async function Home() {
  const { packages: [first] } = await getPrices();
  return (
    <>
      <section className="dark open"><Mark3D />
        <div><h1><span>شغل على مقاس</span> <span>البيزنس بتاعك</span></h1>
          <p>سوشيال ميديا، تصوير وإخراج ومونتاج، إعلانات، مواقع وتطبيقات وسيستم. كله من مكان واحد.</p>
          <div className="row"><Book /><Link className="btn ghost big" href="/services">شوف الخدمات</Link></div></div>
      </section>

      <section className="proof"><h2>براندات اشتغلنا عليها</h2><Row list={BRANDS.slice(0, 8)} /><Row list={BRANDS.slice(8)} back />
        <dl className="figures">{FIGURES.map(([n, t]) => <div key={t}><dt>{t}</dt><dd data-count>{n}</dd></div>)}</dl></section>

      <section className="band paper"><h2>بنبدأ من مشكلتك</h2><p className="lead">اختار أقرب وضع ليك، وشوف هنرشّح لك إيه.</p><Diagnose /></section>

      <section className="band"><h2>كل اللي بيكبّر البيزنس، تحت سقف واحد</h2><p className="lead">خد خدمة واحدة أو التمانية. إحنا بنرشّح، وإنت بتقرر.</p><ServiceCards /></section>

      <section className="inset"><div className="manifesto"><Mark /><div><h2>خدماتنا ما عندهاش باقات</h2>
        <p>الباقة اتعملت قبل ما حد يعرفك. فيها حاجات هتدفع فيها ومش هتستخدمها، وناقصها الحاجة اللي كانت هتفرق معاك.</p>
        <ul className="crossed" aria-hidden><li>الباقة الفضية</li><li>الباقة الذهبية</li><li>الباقة البلاتينية</li></ul>
        <strong>بنقدّم اللي البيزنس بتاعك محتاجه، وبس.</strong></div></div></section>

      <section className="band"><h2>بنشتغل معاك إزاي</h2><ol className="steps">{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>

      <section className="band dark split" id="ai"><div><h2>اشتراك يوفّر لك تكلفة الفريق</h2>
        <p className="lead">اشتراك شهري ثابت{first && <>، يبدأ من <b>{money(first.price, first.currency)}</b></>}، بتحكي عن نشاطك أونلاين، فيكتب لك خطة 90 يوم وسكريبتاتها وتصميماتها، وإنت بتعتمد من موبايلك.</p>
        <Link className="btn primary big" href="/ai">شوف الاشتراك</Link></div>
        <AiDemo />
        <div className="compare"><table><thead><tr><td /><th scope="col">شغل على مقاسك</th><th scope="col">اشتراك الذكاء الاصطناعي</th></tr></thead><tbody>
          <tr><th scope="row">مين بيكتب ويصمم</th><td>فريق مارس</td><td>الذكاء الاصطناعي</td></tr>
          <tr><th scope="row">السعر</th><td>عرض مكتوب حسب احتياجك</td><td>ثابت كل شهر</td></tr>
          <tr><th scope="row">التصوير والمونتاج</th><td>ضمن العرض لو محتاجهم</td><td>تصور بموبايلك، أو تحجز الفريق</td></tr>
          <tr><th scope="row">البداية</th><td>استشارة مع المؤسس</td><td>أونلاين في أي وقت</td></tr>
          <tr><th scope="row">أنسب لـ</th><td>إعلانات، مواقع، سيستم، وإدارة كاملة</td><td>بيزنس صغير محتاج محتوى منتظم</td></tr></tbody></table></div></section>

      <section className="founder band paper"><img className="photo" src="/founder.webp" alt="المهندس مارتن فريد" width={900} height={900} loading="lazy" />
        <div><h2>كل بيزنس ياخد اللي محتاجه، وبس</h2><p className="lead">دي الفكرة اللي المهندس مارتن فريد أسس عليها Mars.</p><Link className="btn quiet big" href="/about">اعرف قواعد شغلنا</Link></div></section>

      <Consult />
    </>
  );
}
