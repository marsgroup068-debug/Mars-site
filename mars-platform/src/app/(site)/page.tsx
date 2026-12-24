import Link from "next/link";
import { Book, Consult, Mark } from "@/components/site";
import { Diagnose } from "@/components/site-forms";
import { money } from "@/lib/count";
import { BRANDS, SERVICES } from "@/lib/services";
import { getPrices } from "@/lib/site";

const STEPS = [["بنسمعك", "نقعد معاك ونعرف البيزنس بيكسب منين وواقف فين."], ["بنرشّح", "نقولك محتاج إيه ومش محتاج إيه، وليه."],
  ["بنتفق", "عرض مكتوب على مقاسك: الشغل، المدة، والتكلفة."], ["بننفّذ ونراجع", "شغل بمواعيد، وتقرير واضح، وتعديل حسب النتيجة."]];

export default async function Home() {
  const { packages: [first] } = await getPrices();
  return (
    <>
      <section className="dark open"><Mark />
        <div><h1>شغل على مقاس <span>البيزنس بتاعك</span></h1>
          <p>سوشيال ميديا، تصوير وإخراج ومونتاج، إعلانات، مواقع وتطبيقات وسيستم. كله من مكان واحد.</p>
          <div className="row"><Book /><Link className="btn ghost big" href="/services">شوف الخدمات</Link></div></div>
      </section>

      <section className="proof"><h2 className="sr">براندات اشتغلنا عليها</h2>
        <ul className="logos">{BRANDS.map(([file, name, field]) => <li key={file}><img src={`/brands/${file}.webp`} alt={`${name}، ${field}`} width={360} height={360} /></li>)}</ul>
        <dl className="figures"><div><dt>براند اشتغلنا عليه</dt><dd>18</dd></div><div><dt>مجال مختلف، من الملابس للمحاماة</dt><dd>13</dd></div><div><dt>خدمات تحت سقف واحد</dt><dd>8</dd></div><div><dt>سنين خبرة في المجال</dt><dd>4</dd></div></dl>
      </section>

      <section className="band"><h2>بنبدأ من مشكلتك</h2><p className="lead">اختار أقرب وضع ليك، وشوف هنرشّح لك إيه.</p><Diagnose /></section>

      <section className="band paper"><h2>كل اللي بيكبّر البيزنس، تحت سقف واحد</h2><p className="lead">خد خدمة واحدة أو التمانية. إحنا بنرشّح، وإنت بتقرر.</p>
        <ul className="index">{SERVICES.map((s) => <li key={s.slug}><Link href={`/services/${s.slug}`}><h3>{s.name}</h3><p>{s.line}</p></Link></li>)}</ul></section>

      <section className="band manifesto"><Mark /><div><h2>خدماتنا ما عندهاش باقات</h2>
        <p>الباقة اتعملت قبل ما حد يعرفك. فيها حاجات هتدفع فيها ومش هتستخدمها، وناقصها الحاجة اللي كانت هتفرق معاك.</p>
        <ul aria-hidden><li>الباقة الفضية</li><li>الباقة الذهبية</li><li>الباقة البلاتينية</li></ul>
        <strong>بنقدّم اللي البيزنس بتاعك محتاجه، وبس.</strong></div></section>

      <section className="band"><h2>بنشتغل معاك إزاي</h2><ol className="steps">{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>

      <section className="band dark split" id="ai"><div><h2>اشتراك يوفّر لك تكلفة الفريق</h2>
        <p className="lead">اشتراك شهري ثابت{first && <>، يبدأ من <b>{money(first.price, first.currency)}</b></>}. بتحكي عن نشاطك أونلاين، فيكتب لك خطة 90 يوم وسكريبتاتها وتصميماتها، وإنت بتعتمد من موبايلك.</p>
        <Link className="btn primary big" href="/ai">شوف الاشتراك</Link></div>
        <table><thead><tr><td /><th scope="col">شغل على مقاسك</th><th scope="col">اشتراك الذكاء الاصطناعي</th></tr></thead><tbody>
          <tr><th scope="row">مين بيكتب ويصمم</th><td>فريق مارس</td><td>الذكاء الاصطناعي</td></tr>
          <tr><th scope="row">السعر</th><td>عرض مكتوب حسب احتياجك</td><td>ثابت كل شهر</td></tr>
          <tr><th scope="row">التصوير والمونتاج</th><td>ضمن العرض لو محتاجهم</td><td>تصور بموبايلك، أو تحجز الفريق</td></tr>
          <tr><th scope="row">البداية</th><td>استشارة مع المؤسس</td><td>أونلاين في أي وقت</td></tr>
          <tr><th scope="row">أنسب لـ</th><td>إعلانات، مواقع، سيستم، وإدارة كاملة</td><td>بيزنس صغير محتاج محتوى منتظم</td></tr></tbody></table></section>

      <section className="founder dark"><img src="/founder.webp" alt="المهندس مارتن فريد" width={900} height={900} loading="lazy" />
        <div><h2>المهندس مارتن فريد</h2><p>أسس Mars على فكرة واحدة: كل بيزنس ياخد اللي محتاجه، وبس.</p><Link href="/about">اعرف قواعد شغلنا</Link></div></section>

      <Consult />
    </>
  );
}
