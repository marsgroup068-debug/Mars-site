import type { Metadata } from "next";
import Link from "next/link";
import { Consult, ServiceCards } from "@/components/site";
import { Diagnose } from "@/components/site-forms";

export const metadata: Metadata = { title: "الخدمات", description: "إدارة سوشيال ميديا، كتابة محتوى، تصوير، مونتاج، إعلانات ممولة، تصميم، مواقع وتطبيقات، وسيستم إدارة." };
export default function Page() {
  return (
    <>
      <section className="dark head"><h1>كل اللي بيكبّر البيزنس، تحت سقف واحد</h1><p>خد خدمة واحدة أو التمانية. إحنا بنرشّح، وإنت بتقرر.</p></section>
      <section className="band"><ServiceCards as="h2" /></section>
      <section className="band paper"><h2>مش عارف تبدأ بإيه؟</h2><p className="lead">اختار أقرب وضع ليك.</p><Diagnose /></section>
      <section className="band split"><h2>ولو عايز توفّر</h2><div><p className="lead">اشتراك الذكاء الاصطناعي بيكتب الخطة والسكريبتات والتصميمات بسعر شهري ثابت، والتصوير تحجزه وقت ما تحتاجه.</p><Link className="btn quiet big" href="/ai">شوف الاشتراك</Link></div></section>
      <Consult need="unsure" />
    </>
  );
}
