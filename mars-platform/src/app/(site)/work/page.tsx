import type { Metadata } from "next";
import Link from "next/link";
import { Consult, Works } from "@/components/site";
import { BRANDS } from "@/lib/services";
import { getWorks } from "@/lib/site";

export const metadata: Metadata = { title: "أعمالنا", description: "علامات عملنا معها في الأزياء والإلكترونيات والعقارات والتعليم والمحاماة وغيرها." };
export default async function Page() {
  const works = await getWorks();
  return (
    <>
      <section className="dark head"><h1>18 علامة تجارية في 13 مجالًا</h1><p>من الأزياء إلى المحاماة. تتغير المجالات، ويبقى المنهج واحدًا: الفهم أولًا، ثم التنفيذ.</p></section>
      {works.length > 0 && <section className="band"><h2>مختارات من أعمالنا</h2><Works list={works} /></section>}
      <section className="band paper"><h2>علامات منحتنا ثقتها</h2><ul className="brands">{BRANDS.map(([file, name, field]) => <li key={file}><img src={`/brands/${file}.webp`} alt="" width={360} height={360} loading="lazy" /><h3>{name}</h3><p>{field}</p></li>)}</ul></section>
      <section className="band split dark"><div><h2>شركة كاملة في شاشة واحدة</h2><p className="lead">نظام إدارة طوّرناه لشركتنا أولًا، ونصمم على أساسه أنظمة تناسب عملك. 14 قسمًا تشمل العملاء والمبيعات والمالية والمهام والموظفين والتقارير.</p><Link href="/services/systems">أنظمة الإدارة</Link></div>
        <figure><img src="/system.webp" alt="لوحة تحكم نظام مارس وفيها العملاء والإيرادات ومراحل البيع" width={1500} height={938} loading="lazy" /><figcaption>صورة من نسخة المعاينة، والبيانات المعروضة تجريبية.</figcaption></figure></section>
      <section className="band"><h2>إنتاجات أصلية من مارس</h2><div className="series"><div><h3>موجة 64</h3><p>مسلسل رسوم متحركة للكبار قيد التطوير، في حلقات قصيرة باللهجة المصرية.</p></div><div><h3>شمشون</h3><p>مسلسل يُنتج بالذكاء الاصطناعي في 60 حلقة مخططة، يمزج التاريخ بالخيال.</p></div></div></section>
      <Consult />
    </>
  );
}
