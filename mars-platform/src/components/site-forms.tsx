"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { Action } from "@/lib/actions";
import { CASES, OTHER_NEEDS, SERVICES, serviceOf } from "@/lib/services";

export function EnquiryForm({ action, need = "consult" }: { action: Action; need?: string }) {
  const [state, dispatch, pending] = useActionState(action, {}), done = useRef<HTMLDivElement>(null);
  useEffect(() => { if (state.ok) done.current?.focus(); }, [state.ok]);
  if (state.ok) return <div className="thanks" ref={done} tabIndex={-1} role="status"><h3>طلبك وصلنا</h3><p>هنكلمك على الرقم اللي كتبته ونتفق على ميعاد.</p></div>;
  return (
    <form className="enquiry" onSubmit={(e) => { e.preventDefault(); const form = new FormData(e.currentTarget); if (!pending) startTransition(() => dispatch(form)); }}>
      <label>اسمك<input name="name" required maxLength={100} autoComplete="name" /></label>
      <label>رقم الموبايل<input name="phone" type="tel" dir="ltr" required maxLength={40} autoComplete="tel" /></label>
      <label>اسم البيزنس ومجاله<input name="business" maxLength={150} autoComplete="organization" /></label>
      <label>محتاج إيه<select name="need" defaultValue={need}>
        {Object.entries(OTHER_NEEDS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        {SERVICES.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></label>
      <label className="full">احكيلنا باختصار<textarea name="message" rows={4} maxLength={2000} placeholder="بتبيع إيه، وواقف فين دلوقتي" /></label>
      <label className="trap" aria-hidden>موقعك<input name="website" tabIndex={-1} autoComplete="off" /></label>
      <div className="full submit-row"><button className="btn primary big" disabled={pending}>{pending ? "بيتبعت..." : "ابعت طلبك"}</button>{state.error && <span role="alert" className="error">{state.error}</span>}</div>
    </form>
  );
}

/** The visitor picks where the business stands and gets what it needs, and what it can skip. */
export function Diagnose() {
  const [at, setAt] = useState(0), c = CASES[at]!;
  return (
    <div className="diagnose">
      <div className="cases" role="group" aria-label="وضعك دلوقتي">{CASES.map((x, i) => <button key={x.now} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>{x.now}</button>)}</div>
      <div className="advice" aria-live="polite" key={at}>
        <p>اللي محتاجه</p><strong>{c.need}</strong>
        <p>اللي هنقولك وفّره</p><s>{c.save}</s>
        <ul>{c.go.map((g) => <li key={g}><Link href={`/services/${g}`}>{serviceOf(g)!.name}</Link></li>)}</ul>
      </div>
    </div>
  );
}

const LINKS = [["/services", "الخدمات"], ["/work", "أعمالنا"], ["/ai", "اشتراك الذكاء الاصطناعي"], ["/about", "مين إحنا"]];
export function SiteNav() {
  const path = usePathname(), [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <>
      <button type="button" className="menu" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>{open ? "اقفل" : "القايمة"}</button>
      <nav id="site-nav" aria-label="الموقع" data-open={open || undefined}>
        {LINKS.map(([href, text]) => <Link key={href} href={href!} aria-current={path === href || path.startsWith(`${href}/`) ? "page" : undefined}>{text}</Link>)}
        <Link href="/app">حساب المشتركين</Link>
        <Link className="btn primary" href="/contact">احجز استشارة مجانية</Link>
      </nav>
    </>
  );
}
