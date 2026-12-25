"use client";
import { ChevronDown, Copy, GripVertical, Menu, Plus, Search, Trash2, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, type FormEvent, Fragment, type ReactNode, useContext, useEffect, useRef, useState, useTransition } from "react";
import { search } from "@/actions/people";
import type { Result } from "@/lib/form";
import { egp, num, whatsapp } from "@/lib/words";

type Action = (fd: FormData) => Promise<Result | void>;
type Data = Record<string, string | number | null | undefined>;
const form = (data: Data) => { const fd = new FormData(); for (const [k, v] of Object.entries(data)) if (v != null) fd.set(k, String(v)); return fd; };

// ---------- Messages at the bottom of the screen ----------
const toast = (text: string, bad = false) => window.dispatchEvent(new CustomEvent("toast", { detail: { text, bad } }));
export function Toasts() {
  const [t, set] = useState<{ text: string; bad: boolean; n: number } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>, n = 0;
    const on = (e: Event) => { clearTimeout(timer); set({ ...(e as CustomEvent).detail, n: ++n }); timer = setTimeout(() => set(null), 4500); };
    window.addEventListener("toast", on);
    return () => { clearTimeout(timer); window.removeEventListener("toast", on); };
  }, []);
  return <div className="toasts" role="status">{t && <p key={t.n} data-bad={t.bad || undefined}>{t.text}</p>}</div>;
}
/** Calls a server action and always ends in a sentence, even when the network or the page is out of date. */
function useAct() {
  const [busy, start] = useTransition(), router = useRouter();
  const run = (action: Action, fd: FormData, done: (r: Result) => void) => start(async () => {
    let r: Result;
    try { r = (await action(fd)) ?? {}; }
    catch (e) {
      if (typeof e === "object" && e && "digest" in e && String(e.digest).startsWith("NEXT_")) throw e;
      r = { error: navigator.onLine ? "ماوصلناش للسيرفر. حدّث الصفحة وجرب تاني." : "مفيش إنترنت. جرب تاني لما يرجع." };
    }
    start(() => { done(r); if (r.href) router.push(r.href); });
  });
  return [busy, run] as const;
}

// ---------- Dialogs and forms ----------
const Close = createContext<(() => void) | null>(null);
export function Modal({ title, label, className = "btn", wide, children }: { title: string; label: ReactNode; className?: string; wide?: boolean; children: ReactNode }) {
  const [open, set] = useState(false), ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) ref.current?.showModal(); }, [open]);
  const close = () => { ref.current?.close(); set(false); };
  return <>
    <button type="button" className={className} onClick={() => set(true)}>{label}</button>
    {open && <dialog ref={ref} className={wide ? "wide" : ""} aria-label={title} onClose={() => set(false)}>
      <header><h2>{title}</h2><button type="button" className="icon" onClick={close} aria-label="اقفل"><X /></button></header>
      <Close.Provider value={close}>{children}</Close.Provider>
    </dialog>}
  </>;
}
export function Form({ action, submit, hidden, className = "", children, tone = "primary" }: { action: Action; submit: ReactNode; hidden?: Data; className?: string; children?: ReactNode; tone?: string }) {
  const [busy, run] = useAct(), [error, setError] = useState(""), close = useContext(Close);
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const el = e.currentTarget;
    setError("");
    run(action, new FormData(el), (r) => {
      if (r.error) return setError(r.error);
      if (r.ok) toast(r.ok);
      if (close) close(); else el.reset();
    });
  };
  return <form onSubmit={send} className={`form ${className}`}>
    {Object.entries(hidden ?? {}).map(([k, v]) => v != null && <input key={k} type="hidden" name={k} value={v} />)}
    {children}
    {error && <p className="error" role="alert">{error}</p>}
    <footer><button className={`btn ${tone}`} disabled={busy}>{busy ? "لحظة..." : submit}</button></footer>
  </form>;
}
/** One button, one action. With `ask`, a dialog explains what will happen first. */
export function Act({ action, data = {}, children, ask, className = "btn", label }: { action: Action; data?: Data; children: ReactNode; ask?: string; className?: string; label?: string }) {
  const [busy, run] = useAct();
  if (ask) return <Modal title="متأكد؟" label={children} className={className}><Form action={action} hidden={data} submit="أيوه، كمّل" tone="danger"><p>{ask}</p></Form></Modal>;
  return <button type="button" className={className} disabled={busy} aria-label={label} title={label} onClick={() => run(action, form(data), (r) => (r.error ? toast(r.error, true) : r.ok && toast(r.ok)))}>{children}</button>;
}
/** A select that saves as soon as it changes. */
export function Pick({ action, data, name, value, options, label }: { action: Action; data: Data; name: string; value: string; options: [string, string][]; label: string }) {
  const [busy, run] = useAct();
  return <select className="pick" aria-label={label} value={value} disabled={busy} onChange={(e) => run(action, form({ ...data, [name]: e.target.value }), (r) => (r.error ? toast(r.error, true) : r.ok && toast(r.ok)))}>
    {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
}
/** Filters that live in the address bar, so a view can be shared or bookmarked. */
export function Filter({ name, value, options, label }: { name: string; value: string; options: [string | number, string][]; label: string }) {
  const router = useRouter(), path = usePathname(), params = useSearchParams();
  return <select aria-label={label} value={value} data-on={value ? "" : undefined} onChange={(e) => {
    const q = new URLSearchParams(params); if (e.target.value) q.set(name, e.target.value); else q.delete(name);
    router.push(`${path}?${q}`, { scroll: false });
  }}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
}

// ---------- Drag and drop: a board, and a month ----------
export type Card = { id: number; col: string; node: ReactNode };
function useDrop(cards: Card[], move: (id: number, col: string) => Promise<Result | void>) {
  const [local, setLocal] = useState<Record<number, string>>({}), [drag, setDrag] = useState<number | null>(null), [over, setOver] = useState(""), router = useRouter();
  useEffect(() => setLocal({}), [cards]);
  const drop = async (col: string) => {
    const id = drag; setDrag(null); setOver("");
    if (id == null || cards.find((c) => c.id === id)?.col === col) return;
    setLocal((l) => ({ ...l, [id]: col }));
    let r: Result;
    try { r = (await move(id, col)) ?? {}; } catch { r = { error: "ماتنقلش. حدّث الصفحة وجرب تاني." }; }
    if (r.error) { toast(r.error, true); setLocal({}); } else { if (r.ok) toast(r.ok); router.refresh(); }
  };
  return {
    colOf: (c: Card) => local[c.id] ?? c.col,
    zone: (col: string) => ({ "data-over": over === col || undefined, onDragOver: (e: React.DragEvent) => { if (drag != null) { e.preventDefault(); setOver(col); } }, onDrop: (e: React.DragEvent) => { e.preventDefault(); void drop(col); } }),
    item: (id: number) => ({ draggable: true, "data-drag": drag === id || undefined, onDragStart: (e: React.DragEvent) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(id)); setDrag(id); }, onDragEnd: () => { setDrag(null); setOver(""); } }),
  };
}
export function Board({ cols, cards, action, field }: { cols: [key: string, label: string, tone: string][]; cards: Card[]; action: Action; field: string }) {
  const d = useDrop(cards, (id, col) => action(form({ id, [field]: col })));
  return <div className="board">{cols.map(([key, label, tone]) => {
    const mine = cards.filter((c) => d.colOf(c) === key);
    return <section key={key} {...d.zone(key)} aria-label={label}>
      <h2><i data-tone={tone} />{label}<span>{mine.length}</span></h2>
      {mine.map((c) => <div key={c.id} className="card" {...d.item(c.id)}>{c.node}<div className="move">
        <GripVertical aria-hidden /><Pick action={action} data={{ id: c.id }} name={field} value={key} options={cols.map(([k, l]) => [k, l])} label="انقل لـ" /></div></div>)}
    </section>;
  })}</div>;
}
export function MonthGrid({ days, cards, action, today }: { days: { day: string; label: string; n: number; out: boolean }[]; cards: Card[]; action: Action; today: string }) {
  const d = useDrop(cards, (key, day) => action(form({ id: Math.abs(key), kind: key < 0 ? "shoot" : "content", day })));
  return <div className="month">
    {["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"].map((w) => <b key={w}>{w}</b>)}
    {days.map(({ day, label, n, out }) => {
      const mine = cards.filter((c) => d.colOf(c) === day);
      return <section key={day} data-out={out || undefined} data-today={day === today || undefined} data-empty={!mine.length || undefined} {...d.zone(day)}>
        <h3 aria-label={label}><span className="long">{label}</span><span className="short">{n}</span></h3>
        {mine.map((c) => <div key={c.id} {...d.item(c.id)}>{c.node}</div>)}</section>;
    })}
  </div>;
}

// ---------- Frame ----------
export type NavLink = { href: string; label: string; icon: ReactNode; badge?: number };
export type NavGroup = { title: string; links: NavLink[] };
const within = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
const Links = ({ links, path }: { links: NavLink[]; path: string }) => links.map((l) => <Link key={l.href} href={l.href} aria-current={within(path, l.href) ? "page" : undefined}>{l.icon}<span>{l.label}</span>{!!l.badge && <em>{l.badge}</em>}</Link>);
export function SideNav({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  return <nav aria-label="الأقسام">{groups.map((g) => <Fragment key={g.title}>{g.title && <h2>{g.title}</h2>}<Links links={g.links} path={path} /></Fragment>)}</nav>;
}
export function BottomNav({ links, groups, foot }: { links: NavLink[]; groups: NavGroup[]; foot: ReactNode }) {
  const path = usePathname(), [open, set] = useState(false), ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { set(false); ref.current?.close(); }, [path]);
  return <nav className="bottom" aria-label="التنقل السريع"><Links links={links} path={path} />
    <button type="button" onClick={() => { set(true); ref.current?.showModal(); }} aria-expanded={open}><Menu /><span>المزيد</span></button>
    <dialog ref={ref} className="drawer" aria-label="كل الأقسام" onClose={() => set(false)} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <header><h2>كل الأقسام</h2><button type="button" className="icon" onClick={() => ref.current?.close()} aria-label="اقفل"><X /></button></header>
      {groups.map((g) => <Fragment key={g.title}>{g.title && <h3>{g.title}</h3>}<div onClick={(e) => (e.target as HTMLElement).closest("a") && ref.current?.close()}><Links links={g.links} path={path} /></div></Fragment>)}
      {foot}
    </dialog></nav>;
}
export function SearchBox() {
  const ref = useRef<HTMLDialogElement>(null), input = useRef<HTMLInputElement>(null), router = useRouter(), latest = useRef(0);
  const [found, setFound] = useState<{ title: string; sub: string; href: string }[] | null>(null), [at, setAt] = useState(0), [bad, setBad] = useState(false);
  const open = () => { setFound(null); ref.current?.showModal(); input.current?.select(); };
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.code === "KeyK") { e.preventDefault(); open(); } };
    window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on);
  }, []);
  const look = (q: string) => {
    const n = ++latest.current;
    setTimeout(async () => {
      if (n !== latest.current) return;
      try { const r = q.trim().length < 2 ? null : await search(q); if (n === latest.current) { setFound(r); setAt(0); setBad(false); } } catch { setBad(true); }
    }, 200);
  };
  const go = (href: string) => { ref.current?.close(); router.push(href); };
  return <>
    <button type="button" className="find" onClick={open}><Search /><span>دوّر على عميل أو مهمة</span><kbd dir="ltr">Ctrl K</kbd></button>
    <dialog ref={ref} className="search" aria-label="بحث" onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <input ref={input} type="search" placeholder="اسم عميل، مهمة، محتوى، رقم فاتورة" aria-label="بحث" onChange={(e) => look(e.target.value)} onKeyDown={(e) => {
        if (!found?.length) return;
        if (e.key === "ArrowDown") { e.preventDefault(); setAt((at + 1) % found.length); }
        if (e.key === "ArrowUp") { e.preventDefault(); setAt((at + found.length - 1) % found.length); }
        if (e.key === "Enter") { e.preventDefault(); go(found[at].href); }
      }} />
      {bad ? <p>البحث مش شغال دلوقتي. جرب تاني.</p> : found && (found.length ? <ul>{found.map((r, i) => <li key={r.href}><button type="button" data-at={i === at || undefined} onClick={() => go(r.href)}><b>{r.title}</b><small>{r.sub}</small></button></li>)}</ul> : <p>مفيش نتايج.</p>)}
    </dialog></>;
}
/** Picks up what teammates changed, while the page is visible and nobody is typing. */
export function KeepFresh() {
  const router = useRouter();
  useEffect(() => {
    const go = () => { if (!document.hidden && !document.querySelector("dialog[open]") && !(document.activeElement as HTMLElement)?.matches?.("input,textarea,select")) router.refresh(); };
    const t = setInterval(go, 60000); document.addEventListener("visibilitychange", go);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", go); };
  }, [router]);
  return null;
}

// ---------- Small pieces ----------
const copyText = async (text: string) => { try { await navigator.clipboard.writeText(text); toast("اتنسخ"); } catch { toast("النسخ مش شغال هنا. ظلل النص وانسخه.", true); } };
export const CopyText = ({ text, children }: { text: string; children: ReactNode }) => <button type="button" className="btn small" onClick={() => copyText(text)}><Copy />{children}</button>;
/** A page of ours to hand to someone: copy it or send it on WhatsApp. */
export function ShareLink({ path, phone = "", text }: { path: string; phone?: string; text: string }) {
  const [origin, set] = useState(""); useEffect(() => set(location.origin), []);
  return <div className="share-link"><input readOnly dir="ltr" aria-label="الرابط" value={origin + path} onFocus={(e) => e.target.select()} />
    <button type="button" className="btn small" onClick={() => copyText(origin + path)}><Copy />انسخ</button>
    <a className="btn small" href={whatsapp(phone, `${text}\n${origin}${path}`)} target="_blank" rel="noreferrer">ابعته واتساب</a></div>;
}
export function Invite({ action, id, name, phone }: { action: Action; id: number; name: string; phone: string }) {
  const [busy, run] = useAct(), [path, set] = useState("");
  return path ? <div className="stack"><p>الرابط ده لـ {name} بس، وشغال 7 أيام ولمرة واحدة. منه يحدد كلمة السر ويدخل.</p><ShareLink path={path} phone={phone} text={`أهلًا ${name}، ده رابط دخولك على سيستم مارس:`} /></div>
    : <button type="button" className="btn small" disabled={busy} onClick={() => run(action, form({ id }), (r) => (r.error ? toast(r.error, true) : set(r.ok ?? "")))}>اعمل رابط دخول</button>;
}
export function Lines({ title = "", price = 0 }: { title?: string; price?: number }) {
  const [list, set] = useState([{ k: 0, title, qty: "1", price: price ? String(price) : "" }]), [less, setLess] = useState(""), [tax, setTax] = useState("");
  const edit = (k: number, v: object) => set(list.map((l) => (l.k === k ? { ...l, ...v } : l)));
  const sub = list.reduce((n, l) => n + (Number(l.qty) || 0) * (Number(l.price) || 0), 0) - (Number(less) || 0);
  return <fieldset className="lines"><legend>البنود</legend>
    {list.map((l) => <div key={l.k}><input name="item_title" aria-label="وصف البند" placeholder="وصف البند" value={l.title} onChange={(e) => edit(l.k, { title: e.target.value })} required />
      <input name="item_qty" aria-label="العدد" inputMode="decimal" value={l.qty} onChange={(e) => edit(l.k, { qty: e.target.value })} /><input name="item_price" aria-label="السعر" placeholder="السعر" inputMode="decimal" value={l.price} onChange={(e) => edit(l.k, { price: e.target.value })} required />
      <button type="button" className="icon" aria-label="شيل البند" disabled={list.length === 1} onClick={() => set(list.filter((x) => x.k !== l.k))}><Trash2 /></button></div>)}
    <button type="button" className="btn small" onClick={() => set([...list, { k: Math.max(...list.map((l) => l.k)) + 1, title: "", qty: "1", price: "" }])}><Plus />بند كمان</button>
    <div className="cols"><label>خصم<input name="discount" inputMode="decimal" value={less} onChange={(e) => setLess(e.target.value)} /></label><label>ضريبة %<input name="tax_rate" inputMode="decimal" value={tax} onChange={(e) => setTax(e.target.value)} placeholder="0" /></label></div>
    <p className="sum">الإجمالي <b>{egp(sub * (1 + (Number(tax) || 0) / 100))}</b></p></fieldset>;
}
/** Money in and out share one form; the fields follow the kind that is chosen. */
export function EntryFields({ kinds, accounts, categories, clients, today }: { kinds: "in" | "out"; accounts: { id: number; name: string }[]; categories: { id: number; name: string; kind: string; counts_as: string }[]; clients: { id: number; name: string }[]; today: string }) {
  const [kind, set] = useState<string>(kinds), [cat, setCat] = useState(""), ads = categories.find((c) => String(c.id) === cat)?.counts_as === "ads";
  return <>
    <div className="seg" role="radiogroup" aria-label="نوع الحركة">{[["in", "دخل"], ["out", "مصروف"], ["transfer", "تحويل"]].map(([v, l]) => <label key={v}><input type="radio" name="kind" value={v} checked={kind === v} onChange={() => { set(v); setCat(""); }} />{l}</label>)}</div>
    <div className="cols"><label>المبلغ<input name="amount" inputMode="decimal" required autoFocus /></label><label>التاريخ<input type="date" name="on_date" defaultValue={today} max={today} required /></label></div>
    {kind !== "transfer" && <label>البند<select name="category_id" value={cat} onChange={(e) => setCat(e.target.value)} required><option value="">اختار</option>{categories.filter((c) => c.kind === kind).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
    <div className="cols"><label>{kind === "in" ? "دخل على" : "خرج من"}<select name="account_id" required>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
      {kind === "transfer" ? <label>لـ<select name="to_account_id" required defaultValue={accounts[1]?.id}>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
        : <label>العميل {!ads && <i>(لو يخص عميل)</i>}<select name="client_id" required={ads}><option value="">{ads ? "اختار" : "مش مربوط بعميل"}</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}</div>
    <label>ملاحظة<input name="note" maxLength={500} /></label></>;
}
export const PrintButton = () => <button type="button" className="btn" onClick={() => window.print()}>اطبع أو احفظ PDF</button>;
export function More({ children, label }: { children: ReactNode; label: string }) { return <details className="more"><summary>{label}<ChevronDown /></summary>{children}</details>; }

// ---------- Chart ----------
/** On a phone the open section can sit past the edge of the row of tabs. */
export function ShowTab() {
  const at = useSearchParams().get("tab");
  useEffect(() => { const t = document.querySelector<HTMLElement>(".tabs [aria-current]"), row = t?.parentElement; if (t && row) row.scrollLeft += t.getBoundingClientRect().left + t.offsetWidth / 2 - (row.getBoundingClientRect().left + row.offsetWidth / 2); }, [at]);
  return null;
}
type Series = { name: string; tone: "in" | "out" | "won" };
/** Columns by month, one axis. `diff` adds the first series minus the second to the tooltip. */
export function BarChart({ data, series, unit = "ج.م", diff }: { data: { label: string; values: number[] }[]; series: Series[]; unit?: string; diff?: string }) {
  const [at, set] = useState<number | null>(null), all = data.flatMap((d) => d.values), max = Math.max(0, ...all), min = Math.min(0, ...all), size = Math.max(max - min, unit === "ج.م" ? 1 : 4);
  const step = [1, 2, 2.5, 5, 10].map((x) => x * 10 ** Math.floor(Math.log10(size / 3))).find((x) => size / x <= 4 && (unit === "ج.م" || Number.isInteger(x))) ?? size;
  const low = Math.floor(min / step) * step, high = Math.max(Math.ceil(max / step) * step, low + step), up = (v: number) => `${((v - low) / (high - low)) * 100}%`, say = (v: number) => unit === "ج.م" ? egp(v) : `${num(v)} ${unit}`;
  return <figure className="chart">{series.length > 1 && <figcaption>{series.map((s) => <span key={s.name}><i className={s.tone} />{s.name}</span>)}</figcaption>}
    <div className="plot" onMouseLeave={() => set(null)}>
      {Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => low + i * step).map((v) => <div key={v} className="grid-line" data-zero={(v === 0 && low < 0) || undefined} style={{ bottom: up(v) }}><span dir="ltr">{new Intl.NumberFormat("en-US", { notation: "compact" }).format(v)}</span></div>)}
      <div className="bars">{data.map((d, i) => <button type="button" key={d.label} data-at={at === i || undefined} data-end={i < data.length / 3 ? "first" : i >= (data.length * 2) / 3 ? "last" : undefined} onMouseEnter={() => set(i)} onFocus={() => set(i)} onBlur={() => set(null)} aria-label={`${d.label}: ${series.map((s, j) => `${s.name} ${say(d.values[j])}`).join("، ")}`}>
        {series.map((s, j) => <i key={s.name} className={s.tone} data-under={d.values[j] < 0 || undefined} style={{ height: `${(Math.abs(d.values[j]) / (high - low)) * 100}%`, bottom: up(Math.min(d.values[j], 0)) }} />)}
        {at === i && <span className="tip"><b>{d.label}</b>{series.map((s, j) => <span key={s.name}>{s.name} {say(d.values[j])}</span>)}{diff && <span>{diff} {say(d.values[0] - d.values[1])}</span>}</span>}</button>)}</div>
    </div>
    <div className="xs" data-many={data.length > 6 || undefined} aria-hidden>{data.map((d) => <span key={d.label}>{d.label}</span>)}</div></figure>;
}
