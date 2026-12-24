import "@fontsource-variable/alexandria/wght.css";
import "./site.css";
import Link from "next/link";
import type { ReactNode } from "react";
import { ContactLinks } from "@/components/site";
import { Motion } from "@/components/motion";
import { SiteNav } from "@/components/site-forms";
import { Brand } from "@/components/ui";
import { SERVICES } from "@/lib/services";
import { getContact, siteUrl, whatsappLink } from "@/lib/site";

export const dynamic = "force-dynamic";
export default async function Layout({ children }: { children: ReactNode }) {
  const c = await getContact(), url = siteUrl();
  const org = { "@context": "https://schema.org", "@type": "ProfessionalService", name: "Mars Business Solutions", alternateName: "مارس بزنس سوليوشن", url, logo: `${url}/mars-dark.png`, areaServed: "EG", founder: { "@type": "Person", name: "Martin Farid", alternateName: "مارتن فريد", jobTitle: "Founder & CEO", url: `${url}/founder` },
    telephone: c.phone || c.whatsapp, email: c.email, address: c.address, sameAs: [c.facebook, c.instagram, c.tiktok].filter(Boolean) };
  return (
    <div className="site">
      <a className="skip" href="#main">انتقل إلى المحتوى</a>
      <header className="masthead"><Brand /><SiteNav /></header><Motion />
      <main id="main">{children}</main>
      <footer className="foot dark">
        <div><Brand /><p>تسويق يُفصَّل على مقاس أعمالك.</p><ContactLinks /></div>
        <nav aria-label="الخدمات"><h2>الخدمات</h2>{SERVICES.map((s) => <Link key={s.slug} href={`/services/${s.slug}`}>{s.name}</Link>)}</nav>
        <nav aria-label="الشركة"><h2>الشركة</h2><Link href="/work">أعمالنا</Link><Link href="/about">عن الشركة</Link><Link href="/founder">المؤسس</Link><Link href="/ai">اشتراك الذكاء الاصطناعي</Link><Link href="/contact">استشارة مجانية</Link><Link href="/app">دخول المشتركين</Link></nav>
      </footer>
      {c.whatsapp && <a className="float" href={whatsappLink(c.whatsapp, "مرحبًا، أود الاستفسار عن خدمات مارس")} target="_blank" rel="noopener noreferrer">واتساب</a>}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org).replace(/</g, "\\u003c") }} />
    </div>
  );
}
