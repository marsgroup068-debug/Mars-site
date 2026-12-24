import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Book, Consult, Works } from "@/components/site";
import { serviceOf } from "@/lib/services";
import { getWorks } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = serviceOf((await params).slug);
  return s ? { title: s.name, description: `${s.head}. ${s.line}.` } : {};
}
const STAGES = [["الفكرة", "زاوية تخلي الناس تقف عندها"], ["السكريبت", "هوك، كلام مصري طبيعي، وطلب واضح"], ["التصوير", "إخراج ولقطات متخططة قبل اليوم"], ["المونتاج", "إيقاع سريع وصوت وكتابة على الشاشة"], ["النشر", "مقاس كل منصة وميعاد مناسب"]];

export default async function Page({ params }: Props) {
  const s = serviceOf((await params).slug);
  if (!s) notFound();
  const works = await getWorks(s.slug), film = ["content", "filming", "editing"].includes(s.slug);
  return (
    <>
      <section className="dark head"><p className="crumb"><Link href="/services">الخدمات</Link></p><h1>{s.name}</h1><p>{s.head}.</p><Book need={s.slug}>اسأل عن الخدمة</Book></section>
      <section className="band split"><p className="lead big">{s.lead}</p>
        <dl className="gets">{s.gets.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></section>
      {s.slug === "systems" && <section className="band paper"><h2>من جوه سيستم مارس</h2><figure><img src="/system.webp" alt="لوحة تحكم فيها العملاء والإيرادات ومراحل البيع" width={1500} height={938} loading="lazy" /><figcaption>14 قسم: عملاء، مبيعات، مالية، مهام، موظفين، تقارير وغيرها. البيانات في الصورة تجريبية.</figcaption></figure></section>}
      {works.length > 0 && <section className="band paper"><h2>من شغلنا</h2><Works list={works} /></section>}
      {film && <section className="band paper"><h2>من الفكرة للشاشة</h2><ol className="steps five">{STAGES.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>}
      <section className="band fit"><div><h2>محتاجها لو</h2><p>{s.yes}</p></div><div><h2>وفّرها لو</h2><p>{s.no}</p></div></section>
      <section className="band along"><h2>بتشتغل أحسن مع</h2><ul className="index">{s.next.map((n) => serviceOf(n)!).map((x) => <li key={x.slug}><Link href={`/services/${x.slug}`}><h3>{x.name}</h3><p>{x.line}</p></Link></li>)}</ul></section>
      <Consult need={s.slug} />
    </>
  );
}
