import type { Metadata } from "next";
import Link from "next/link";
import { Book, Consult, Mark } from "@/components/site";

export const metadata: Metadata = { title: "عن الشركة", description: "Mars Business Solutions شركة تسويق متكاملة تعمل بمبدأ واحد: الفهم قبل التنفيذ." };
const RULES = [["التشخيص يسبق الخطة", "نفهم العمل والسوق أولًا، ثم نكتب."], ["هدف واحد لكل مرحلة", "وعي أو تواصل أو مبيعات، وكل المحتوى في خدمته."], ["المحتوى يسبق الإعلان", "الإعلان يضاعف أثر الموجود، فليكن الموجود قويًا."],
  ["نختبر، ثم نتوسع", "تزيد الميزانية على ما أثبت جدواه فقط."], ["سرعة الاستجابة جزء من الخطة", "الرسالة التي لم يُرد عليها استثمار ضائع."], ["القرار للأرقام", "ما لا يحقق نتيجة يتوقف، مهما بدا جميلًا."]];
const PLAN = [["التشخيص", "تحليل المنافسين ونقاط القوة والضعف قبل أي إعلان"], ["الجمهور", "من يشتري، ولماذا، وما الذي يمنعه"], ["الرسالة", "سبب واحد واضح لاختيارك دون غيرك"], ["المحتوى", "يعرّف، ثم يُقنع، ثم يبيع"], ["الإعلانات", "اختبار محدود، ثم توسيع الناجح"], ["القياس", "مراجعة أسبوعية وقرارات مبنية على الأرقام"]];
export default function Page() {
  return (
    <>
      <section className="dark head"><h1><span>نفهم أولًا.</span> <span>ثم نصنع الفارق.</span></h1><p>Mars Business Solutions شركة تسويق متكاملة تجمع الاستراتيجية والإبداع والتقنية تحت سقف واحد. عملنا مع 18 علامة تجارية في 13 مجالًا، وبدأنا مع كل منها بالسؤال نفسه: ما الذي يحتاجه هذا العمل فعلًا؟</p><Book /></section>
      <section className="band"><h2>مبادئ لا نتنازل عنها</h2><dl className="rules">{RULES.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></section>
      <section className="inset"><div className="manifesto"><Mark /><div><h2>شريك في القرار، لا مجرد منفّذ</h2><p>نستمع ونحلل ونوصي، ونرافقك خطوة بخطوة. وإن كان هناك ما لا تحتاجه، فسنخبرك بذلك.</p></div></div></section>
      <section className="band"><h2>أسس الخطة التسويقية</h2><p className="lead">ست مراحل متتابعة، تُبنى كل منها على ما قبلها.</p><ol className="steps three">{PLAN.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>
      <section className="band paper split"><h2>من يقود مارس؟</h2><div><p className="lead">المهندس مارتن فريد، المؤسس والرئيس التنفيذي، يلتقي بنفسه أصحاب الأعمال في جلستهم الأولى.</p><Link className="btn quiet big" href="/founder">تعرّف على المؤسس</Link></div></section>
      <Consult />
    </>
  );
}
