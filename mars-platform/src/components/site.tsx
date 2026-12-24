import type { CSSProperties } from "react";
import Link from "next/link";
import { sendEnquiry } from "@/app/(site)/actions";
import { MARK } from "@/lib/mark";
import { SERVICES, serviceOf } from "@/lib/services";
import { Scene } from "./scenes";
import { getContact, whatsappLink, type Work } from "@/lib/site";
import { EnquiryForm } from "./site-forms";

/** The M from the logo, used large behind the openings. */
export const Mark = () => (
  <svg className="mark" viewBox="0 0 299 204" aria-hidden><path fill="currentColor" d={MARK} /></svg>
);
export async function ContactLinks() {
  const c = await getContact();
  const list = [c.whatsapp && ["واتساب", whatsappLink(c.whatsapp)], c.phone && [c.phone, `tel:${c.phone}`], c.email && [c.email, `mailto:${c.email}`],
    c.facebook && ["فيسبوك", c.facebook], c.instagram && ["إنستجرام", c.instagram], c.tiktok && ["تيك توك", c.tiktok]].filter((x) => !!x) as [string, string][];
  if (!list.length && !c.address) return null;
  return <ul className="reach">{list.map(([text, href]) => <li key={href}><a href={href} {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}><bdi>{text}</bdi></a></li>)}{c.address && <li>{c.address}</li>}</ul>;
}
/** The closing invitation: the free session and the form that books it. */
export function Consult({ need, title = "خمس وأربعون دقيقة قد تغيّر مسار عملك", as: H = "h2" }: { need?: string; title?: string; as?: "h1" | "h2" }) {
  return (
    <section className="band closing" id="consult"><div className="panel dark consult">
      <div><H>{title}</H><p>جلسة استشارية مجانية مع المؤسس، المهندس مارتن فريد، نقرأ فيها موقع علامتك ونحدد أولوياتها.</p>
        <dl><div><dt>وضعك الحالي</dt><dd>حضورك ومحتواك وإعلاناتك</dd></div><div><dt>السوق من حولك</dt><dd>المنافسون والفرصة المتاحة بينهم</dd></div><div><dt>الخطوة التالية</dt><dd>ما تحتاجه الآن، وما يمكن تأجيله</dd></div></dl>
        <ContactLinks /></div>
      <EnquiryForm action={sendEnquiry} need={need} />
    </div></section>
  );
}
export function Works({ list }: { list: Work[] }) {
  return <ul className="works">{list.map((w) => <li key={w.id}><img src={`/api/work/${w.id}`} alt="" loading="lazy" /><h3>{w.title}</h3><p>{[w.brand, serviceOf(w.service)?.name].filter(Boolean).join("، ")}</p>
    {w.url && <a href={w.url} target="_blank" rel="noopener noreferrer">عرض العمل<span className="sr"> {w.title}</span></a>}</li>)}</ul>;
}
export const Book = ({ need, children = "احجز استشارتك المجانية" }: { need?: string; children?: string }) => <Link className="btn primary big" href={need ? `/contact?need=${need}` : "/contact"}>{children}</Link>;
export const ServiceCards = ({ only, as: H = "h3" }: { only?: readonly string[]; as?: "h2" | "h3" }) => (
  <ul className="cards">{(only ? only.map((o) => serviceOf(o)!) : SERVICES).map((s) => <li key={s.slug}><Link href={`/services/${s.slug}`}><Scene name={s.slug} /><H>{s.name}</H><p>{s.line}</p></Link></li>)}</ul>
);
/** A sentence whose words light up as the page is scrolled. */
export const Scrub = ({ text }: { text: string }) => { const words = text.split(" "); return <p className="scrub" style={{ "--n": words.length } as CSSProperties}>{words.map((w, i) => <span key={i} style={{ "--i": i } as CSSProperties}>{w} </span>)}</p>; };
/** The eight services side by side. On a wide screen the row moves sideways while the page is scrolled. */
export const ServiceRail = () => (
  <ul className="rail">{SERVICES.map((s) => <li key={s.slug}><Link href={`/services/${s.slug}`}><Scene name={s.slug} /><div><h3>{s.name}</h3><p>{s.line}.</p><ul>{s.gets.slice(0, 3).map(([t]) => <li key={t}>{t}</li>)}</ul><span className="more">تفاصيل الخدمة</span></div></Link></li>)}</ul>
);
