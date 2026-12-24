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
export function Consult({ need, title = "45 دقيقة مع المؤسس، مجانا", as: H = "h2" }: { need?: string; title?: string; as?: "h1" | "h2" }) {
  return (
    <section className="band closing" id="consult"><div className="panel dark consult">
      <div><H>{title}</H><p>جلسة مع المهندس مارتن فريد، ندرس فيها موقف البراند بتاعك.</p>
        <dl><div><dt>وضعك دلوقتي</dt><dd>صفحاتك ومحتواك وإعلاناتك</dd></div><div><dt>السوق حواليك</dt><dd>منافسينك وفرصتك وسطهم</dd></div><div><dt>الخطوة الجاية</dt><dd>محتاج إيه، ومش محتاج إيه</dd></div></dl>
        <ContactLinks /></div>
      <EnquiryForm action={sendEnquiry} need={need} />
    </div></section>
  );
}
export function Works({ list }: { list: Work[] }) {
  return <ul className="works">{list.map((w) => <li key={w.id}><img src={`/api/work/${w.id}`} alt="" loading="lazy" /><h3>{w.title}</h3><p>{[w.brand, serviceOf(w.service)?.name].filter(Boolean).join("، ")}</p>
    {w.url && <a href={w.url} target="_blank" rel="noopener noreferrer">شوف الشغل<span className="sr"> {w.title}</span></a>}</li>)}</ul>;
}
export const Book = ({ need, children = "احجز استشارة مجانية" }: { need?: string; children?: string }) => <Link className="btn primary big" href={need ? `/contact?need=${need}` : "/contact"}>{children}</Link>;
export const ServiceCards = ({ only, as: H = "h3" }: { only?: readonly string[]; as?: "h2" | "h3" }) => (
  <ul className="cards">{(only ? only.map((o) => serviceOf(o)!) : SERVICES).map((s) => <li key={s.slug}><Link href={`/services/${s.slug}`}><Scene name={s.slug} /><H>{s.name}</H><p>{s.line}</p></Link></li>)}</ul>
);
