import type { Metadata } from "next";
import { Consult, Mark } from "@/components/site";

export const metadata: Metadata = { title: "مين إحنا", description: "Mars Business Solutions أسسها المهندس مارتن فريد على فكرة واحدة: كل بيزنس ياخد اللي محتاجه، وبس." };
const RULES = [["مفيش خطة قبل التشخيص", "بنفهم البيزنس والسوق الأول، وبعدها نكتب."], ["هدف واحد لكل مرحلة", "وعي أو رسايل أو مبيعات، وكل المحتوى بيخدمه."], ["المحتوى قبل الإعلان", "الإعلان بيكبّر اللي موجود، فلازم الموجود يبقى قوي."],
  ["نختبر صغير، ونكبّر الناجح", "الميزانية بتزيد على اللي أثبت نفسه بس."], ["الرد السريع جزء من الخطة", "الرسالة اللي ما اتردش عليها فلوس ضاعت."], ["القرار بالرقم", "اللي ما بيجيبش نتيجة بيقف، حتى لو شكله حلو."]];
const PLAN = [["التشخيص", "تحليل المنافسين ونقاط القوة والضعف قبل أي إعلان"], ["الجمهور", "مين بيشتري، وليه، وإيه اللي بيوقفه"], ["الرسالة", "سبب واحد واضح يختارك عشانه"], ["المحتوى", "بوستات تعرّف، وبعدها تقنع، وبعدها تبيع"], ["الإعلانات", "اختبار بميزانية صغيرة، وبعدها نكبّر الناجح"], ["القياس", "مراجعة كل أسبوع، والقرار بالرقم"]];
export default function Page() {
  return (
    <>
      <section className="founder dark lead-in"><img className="photo" src="/founder.webp" alt="المهندس مارتن فريد، مؤسس Mars Business Solutions" width={900} height={900} />
        <div><h1>كل بيزنس ياخد اللي محتاجه، وبس</h1><p>دي الفكرة اللي المهندس مارتن فريد أسس عليها <bdi>Mars Business Solutions</bdi>. وراها خبرة 4 سنين في المجال، و18 براند.</p></div></section>
      <section className="band"><h2>قواعدنا في أي خطة</h2><dl className="rules">{RULES.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></section>
      <section className="inset"><div className="manifesto"><Mark /><div><h2>شركاء، مش منفذين</h2><p>بنسمع، بنفهم، بنقترح، وبنمشي معاك خطوة بخطوة. ولو في حاجة مش محتاجها، هنقولك وفّرها.</p></div></div></section>
      <section className="band"><h2>أسس الخطة التسويقية</h2><p className="lead">ست خطوات بالترتيب، وكل خطوة مبنية على اللي قبلها.</p><ol className="steps three">{PLAN.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>
      <Consult />
    </>
  );
}
