import type { Metadata } from "next";
import Link from "next/link";
import { Consult, ServiceCards } from "@/components/site";
import { Diagnose } from "@/components/site-forms";

export const metadata: Metadata = { title: "الخدمات", description: "إدارة المنصات الاجتماعية، وصناعة المحتوى، والإنتاج، والمونتاج، والإعلانات الممولة، والهوية البصرية، والمواقع والتطبيقات، وأنظمة الإدارة." };
export default function Page() {
  return (
    <>
      <section className="dark head"><h1>منظومة متكاملة لنمو علامتك</h1><p>ثمانية تخصصات يقودها فريق واحد. اختر ما تحتاجه اليوم، وأضف إليه حين يتوسع عملك.</p></section>
      <section className="band"><ServiceCards as="h2" /></section>
      <section className="band paper"><h2>من أين نبدأ؟</h2><p className="lead">اختر الوصف الأقرب إلى وضعك الحالي، لتطّلع على توصيتنا الأولية.</p><Diagnose /></section>
      <section className="band split"><h2>حضور منتظم بتكلفة أقل</h2><div><p className="lead">يتولى اشتراك الذكاء الاصطناعي إعداد الخطة والسيناريوهات والتصاميم بسعر ثابت، ويبقى التصوير متاحًا بالحجز متى احتجت إليه.</p><Link className="btn quiet big" href="/ai">اكتشف الاشتراك</Link></div></section>
      <Consult need="unsure" />
    </>
  );
}
