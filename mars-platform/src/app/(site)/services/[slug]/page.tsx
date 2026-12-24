import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Scene } from "@/components/scenes";
import { Book, Consult, ServiceCards, Works } from "@/components/site";
import { serviceOf } from "@/lib/services";
import { getWorks } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = serviceOf((await params).slug);
  return s ? { title: s.name, description: `${s.head.replace(/\.$/, "")}. ${s.line}.` } : {};
}
const STAGES = [["الفكرة", "زاوية تستوقف المشاهد"], ["السيناريو", "افتتاحية قوية وحوار طبيعي ودعوة واضحة"], ["التصوير", "إخراج ولقطات مخططة مسبقًا"], ["المونتاج", "إيقاع وصوت ونصوص على الشاشة"], ["النشر", "صيغة كل منصة وتوقيتها"]];

export default async function Page({ params }: Props) {
  const s = serviceOf((await params).slug);
  if (!s) notFound();
  const works = await getWorks(s.slug), film = ["content", "filming", "editing"].includes(s.slug);
  return (
    <>
      <section className="dark head pair"><div><p className="crumb"><Link href="/services">الخدمات</Link></p><h1>{s.name}</h1><p>{s.head.replace(/\.$/, "")}.</p><Book need={s.slug}>اطلب هذه الخدمة</Book></div><Scene name={s.slug} /></section>
      <section className="band split"><p className="lead big">{s.lead}</p>
        <dl className="gets">{s.gets.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></section>
      {s.slug === "systems" && <section className="band paper"><h2>من داخل نظام مارس</h2><figure><img src="/system.webp" alt="لوحة تحكم فيها العملاء والإيرادات ومراحل البيع" width={1500} height={938} loading="lazy" /><figcaption>14 قسمًا تشمل العملاء والمبيعات والمالية والمهام والموظفين والتقارير. البيانات المعروضة تجريبية.</figcaption></figure></section>}
      {works.length > 0 && <section className="band paper"><h2>نماذج من أعمالنا</h2><Works list={works} /></section>}
      {film && <section className="band paper"><h2>من الفكرة إلى الشاشة</h2><ol className="steps five">{STAGES.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>}
      <section className="band fit"><div className="panel"><h2>تناسبك إذا</h2><p>{s.yes}</p></div><div className="panel"><h2>يمكنك تأجيلها إذا</h2><p>{s.no}</p></div></section>
      <section className="band along"><h2>تتكامل مع</h2><ServiceCards only={s.next} /></section>
      <Consult need={s.slug} />
    </>
  );
}
