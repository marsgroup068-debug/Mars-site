import type { Metadata } from "next";
import Link from "next/link";
import { Consult, Works } from "@/components/site";
import { BRANDS } from "@/lib/services";
import { getWorks } from "@/lib/site";

export const metadata: Metadata = { title: "أعمالنا", description: "براندات اشتغلنا عليها في الملابس والإلكترونيات والعقارات والتعليم والمحاماة وغيرها." };
export default async function Page() {
  const works = await getWorks();
  return (
    <>
      <section className="dark head"><h1>18 براند في 13 مجال</h1><p>من محل الشوزات لمكتب المحاماة. المجال بيتغير، وطريقة الشغل واحدة: نفهم الأول، وبعدها ننفّذ.</p></section>
      {works.length > 0 && <section className="band"><h2>نماذج من الشغل</h2><Works list={works} /></section>}
      <section className="band paper"><h2>براندات اشتغلنا عليها</h2><ul className="brands">{BRANDS.map(([file, name, field]) => <li key={file}><img src={`/brands/${file}.webp`} alt="" width={360} height={360} loading="lazy" /><h3>{name}</h3><p>{field}</p></li>)}</ul></section>
      <section className="band split dark"><div><h2>الشركة كلها في شاشة</h2><p className="lead">نظام إدارة بنبنيه لشركتنا الأول، ونقدر نفصّل زيه على شغلك. 14 قسم: عملاء، مبيعات، مالية، مهام، موظفين، تقارير وغيرها.</p><Link href="/services/systems">سيستم الإدارة</Link></div>
        <figure><img src="/system.webp" alt="لوحة تحكم نظام مارس وفيها العملاء والإيرادات ومراحل البيع" width={1500} height={938} loading="lazy" /><figcaption>صورة من نسخة المعاينة، والبيانات اللي فيها تجريبية.</figcaption></figure></section>
      <section className="band"><h2>وبننتج مسلسلاتنا كمان</h2><div className="series"><div><h3>موجة 64</h3><p>مسلسل كرتون للكبار، إنتاج أصلي تحت التطوير. حلقات قصيرة بلهجة مصرية للسوشيال ميديا.</p></div><div><h3>شمشون</h3><p>مسلسل بالذكاء الاصطناعي. 60 حلقة مخططة، نصها تاريخي ونصها خيال.</p></div></div></section>
      <Consult />
    </>
  );
}
