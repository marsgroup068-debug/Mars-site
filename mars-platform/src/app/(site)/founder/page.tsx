import type { Metadata } from "next";
import { Book, Consult, Mark } from "@/components/site";

export const metadata: Metadata = { title: "المؤسس، المهندس مارتن فريد", description: "المهندس مارتن فريد، المؤسس والرئيس التنفيذي لشركة Mars Business Solutions." };
const FACTS = [["18", "علامة تجارية"], ["13", "مجالًا مختلفًا"], ["4", "سنوات من الخبرة"]];
const VIEWS = [["الفهم قبل التنفيذ", "تبدأ كل علاقة عمل بجلسة استماع. ولا تُكتب خطة قبل أن تتضح مصادر الربح وأسباب التعثر."], ["الصراحة قبل البيع", "إن كانت هناك خدمة لا يحتاجها العميل في مرحلته الحالية، فتلك أول توصية يسمعها."], ["النتيجة قبل الشكل", "العمل الجميل بداية جيدة، والرقم الذي يحققه هو الحكم."]];
export default function Page() {
  return (
    <>
      <section className="dark chief first"><img src="/founder.webp" alt="المهندس مارتن فريد" width={1204} height={1190} />
        <div><p className="role">المؤسس والرئيس التنفيذي</p><h1>المهندس مارتن فريد</h1>
          <p>مهندس ورائد أعمال، ومؤسس Mars Business Solutions.</p>
          <dl className="facts">{FACTS.map(([n, t]) => <div key={t}><dt>{t}</dt><dd>{n}</dd></div>)}</dl><Book>احجز جلسة مع المؤسس</Book></div></section>
      <section className="band split"><h2>عن المؤسس</h2><div className="story">
        <p>أسّس المهندس مارتن فريد شركة Mars Business Solutions على مبدأ بسيط في صياغته، صارم في تطبيقه: أن يحصل كل عمل على ما يحتاجه فعلًا، ولا شيء سوى ذلك.</p>
        <p>من هذا المبدأ جاء قرار الشركة ألا تبيع خدماتها في باقات جاهزة، وأن تبدأ كل علاقة عمل بالتشخيص لا بعرض الأسعار.</p>
        <p>وتحت قيادته، جمعت مارس ثمانية تخصصات في فريق واحد، من الاستراتيجية والمحتوى والإنتاج إلى الإعلانات والمواقع وأنظمة الإدارة. وعمل الفريق مع 18 علامة تجارية في مجالات تمتد من الأزياء والعقارات إلى التعليم والمحاماة.</p>
        <p>واليوم يقود توجه الشركة نحو الذكاء الاصطناعي، عبر اشتراك يتيح للأعمال الناشئة خطة تسويقية متكاملة بتكلفة في متناولها.</p></div></section>
      <section className="inset"><div className="manifesto quote"><Mark /><div><blockquote>كل عمل يستحق ما يحتاجه فعلًا، ولا شيء سوى ذلك.</blockquote><p>المهندس مارتن فريد</p></div></div></section>
      <section className="band"><h2>ثلاث قناعات تحكم العمل</h2><ol className="steps three">{VIEWS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>
      <Consult title="اجلس مع المؤسس مباشرة" />
    </>
  );
}
