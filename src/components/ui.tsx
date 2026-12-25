import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { addMonths, due, FORMAT, monthOf, showDate, showMonth, showStamp, STAGE, STAGES, today, type Tone } from "@/lib/words";
import { addComment } from "@/actions/work";
import { Form, ShowTab } from "./client";
import type { Row } from "@/lib/db";

export const Mark = () => <span className="mark" aria-hidden />;
export const Tag = ({ of, k }: { of: Record<string, readonly [string, Tone]>; k: string }) => <span className="tag" data-tone={of[k]?.[1] ?? "grey"}>{of[k]?.[0] ?? k}</span>;
export const Head = ({ title, sub, children, back }: { title: ReactNode; sub?: ReactNode; children?: ReactNode; back?: [href: string, label: string] }) =>
  <header className="head">{back && <Link className="back" href={back[0]}><ChevronRight />{back[1]}</Link>}<div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="acts">{children}</div>}</header>;
export const Panel = ({ title, children, action, className = "" }: { title?: ReactNode; children: ReactNode; action?: ReactNode; className?: string }) =>
  <section className={`panel ${className}`}>{title && <header><h2>{title}</h2>{action}</header>}{children}</section>;
export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => <div className="empty"><b>{title}</b>{children}</div>;
export const Who = ({ name, color, small }: { name?: string | null; color?: number; small?: boolean }) => name
  ? <span className="who"><i data-c={(color ?? 0) % 6} aria-hidden>{[...name.trim()][0]}</i>{small ? <span className="sr">{name}</span> : name}</span> : <span className="who none">محدش</span>;
export const Due = ({ on, done }: { on: string | null; done?: boolean }) => on ? <time dateTime={on} className="due" data-late={(!done && on < today()) || undefined} data-now={(!done && on === today()) || undefined}>{done ? showDate(on) : due(on)}</time> : null;
export const Tabs = ({ tabs, at, base }: { tabs: [key: string, label: string, n?: number][]; at: string; base: string }) =>
  <nav className="tabs" aria-label="أقسام الصفحة">{tabs.map(([k, l, n]) => <Link key={k} scroll={false} href={`${base}${base.includes("?") ? "&" : "?"}tab=${k}`} aria-current={k === at ? "page" : undefined}>{l}{!!n && <em>{n}</em>}</Link>)}<ShowTab /></nav>;
export function MonthNav({ month, base }: { month: string; base: string }) {
  const to = (m: string) => `${base}${base.includes("?") ? "&" : "?"}month=${m.slice(0, 7)}`;
  return <div className="month-nav"><Link className="icon" href={to(addMonths(month, -1))} aria-label="الشهر اللي قبله"><ChevronRight /></Link><b>{showMonth(month)}</b><Link className="icon" href={to(addMonths(month, 1))} aria-label="الشهر اللي بعده"><ChevronLeft /></Link>
    {month !== monthOf(today()) && <Link className="btn small" href={to(monthOf(today()))}>الشهر ده</Link>}</div>;
}
export const People = ({ team, empty = "محدش" }: { team: { id: number; name: string }[]; empty?: string }) => <><option value="">{empty}</option>{team.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</>;
export const Options = ({ of }: { of: Record<string, string | readonly [string, ...unknown[]]> }) => Object.entries(of).map(([k, v]) => <option key={k} value={k}>{typeof v === "string" ? v : v[0]}</option>);
export const Stat = ({ label, value, note, tone, href }: { label: string; value: ReactNode; note?: ReactNode; tone?: string; href?: string }) => {
  const body = <><span>{label}</span><b data-tone={tone}>{value}</b>{note && <small>{note}</small>}</>;
  return href ? <Link className="stat" href={href}>{body}</Link> : <div className="stat">{body}</div>;
};

/** The month at a glance: one mark per promised piece, darker the closer it is to being live. */
export function MonthLine({ items }: { items: { id: number; title: string; format: string; stage: string }[] }) {
  const sorted = [...items].sort((a, b) => STAGES.indexOf(b.stage) - STAGES.indexOf(a.stage));
  return <span className="line">{sorted.map((c) => <Link key={c.id} href={`/content/${c.id}`} data-stage={c.stage} title={`${c.title} (${FORMAT[c.format]}): ${STAGE[c.stage][0]}`}><span className="sr">{c.title}: {STAGE[c.stage][0]}</span></Link>)}</span>;
}
export const LineKey = () => <p className="line-key">{[["idea", "لسه"], ["make", "بيتعمل"], ["client", "بيتراجع"], ["ready", "جاهز"], ["published", "اتنشر"]].map(([k, l]) => <span key={k}><i data-stage={k} />{l}</span>)}</p>;
export function Comments({ about, id, list }: { about: string; id: number; list: Row[] }) {
  return <Panel title="الكلام على الشغل" className="talk">
    {list.length ? <ul>{list.map((m) => <li key={m.id}><Who name={m.author} color={m.color ?? 5} small /><div><b>{m.author}</b> <time>{showStamp(m.created_at)}</time><p className="pre">{m.body}</p></div></li>)}</ul> : <p className="hint">اكتب ملاحظة أو سؤال، وهيوصل إشعار للمسؤول.</p>}
    <Form action={addComment} hidden={{ about, id }} submit="ابعت"><textarea name="body" rows={2} aria-label="تعليق" placeholder="اكتب تعليق" required /></Form></Panel>;
}
