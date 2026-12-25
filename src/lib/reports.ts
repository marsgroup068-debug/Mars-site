import { accounts, INVOICES } from "./work";
import { one, type Row, rows } from "./db";
import { addDays, addMonths, count, daysBetween, egp, ltr, monthEnd, monthOf, num, pickMonth, shortMonth, showDate, STAGE, today } from "./words";

export const SPANS: [string, string][] = [["", "شهر واحد"], ["3", "3 شهور"], ["6", "6 شهور"], ["12", "سنة"]];
/** The chosen months, and the stretch just before them to compare with. A period still running is compared with the same number of days. */
export function pickRange(s: Record<string, string>) {
  const month = pickMonth(s.month), span = SPANS.some(([k]) => k && k === s.span) ? Number(s.span) : 1, now = today();
  const from = addMonths(month, 1 - span), end = monthEnd(month), before = addMonths(from, -span), running = from <= now && now < end;
  const last = addDays(from, -1), same = addDays(before, daysBetween(from, now)), wide = Math.max(span, 6);
  return { month, span, from, end, before, beforeEnd: running && same < last ? same : last, running, first: addMonths(month, 1 - wide), months: Array.from({ length: wide }, (_, i) => addMonths(month, i + 1 - wide)) };
}
export type Range = ReturnType<typeof pickRange>;
export const PROFIT = "entries e join categories c on c.id = e.category_id where e.void_at is null and c.counts_as = 'profit'";
export const CAIRO = (at: string) => `(${at} at time zone 'Africa/Cairo')::date`;
export const bills = (n: number) => n === 1 ? "فاتورة واحدة" : count(n, "فاتورة", "فاتورتين", "فواتير");
export const percent = (part: number, whole: number) => ltr(`${Math.round((part / whole) * 100)}%`);
export const byMonth = (r: Range, list: Row[], keys: string[]) => r.months.map((m) => { const x = list.find((l) => l.m === m); return { label: shortMonth(m), values: keys.map((k) => Number(x?.[k] ?? 0)) }; });
export const monthly = (r: Range) => rows(`select to_char(e.on_date, 'YYYY-MM') || '-01' m, coalesce(sum(e.amount) filter (where e.kind = 'in'), 0) got, coalesce(sum(e.amount) filter (where e.kind = 'out'), 0) spent from ${PROFIT} and e.on_date between $1 and $2 group by 1`, [r.first, r.end]);
export const byCategory = (r: Range) => rows(`select c.name, c.kind, c.code, coalesce(sum(e.amount) filter (where e.on_date >= $1), 0) n, coalesce(sum(e.amount) filter (where e.on_date <= $4), 0) was
  from ${PROFIT} and (e.on_date between $1 and $2 or e.on_date between $3 and $4) group by c.id order by n desc, was desc`, [r.from, r.end, r.before, r.beforeEnd]);
export const total = (list: Row[], kind: string, key = "n") => list.filter((c) => c.kind === kind).reduce((n, c) => n + c[key], 0);
export const unpaid = () => rows(`select * from (${INVOICES}) i where state in ('late','part','open') order by due_on`);

/** Where the company stands today: cash that is really its own, what each month brings, and what it costs before anything else. */
export async function standing() {
  const now = monthOf(today()), [list, ads, fixed, usual] = await Promise.all([accounts(),
    one("select coalesce(sum(case e.kind when 'in' then e.amount else -e.amount end), 0) n from entries e join categories c on c.id = e.category_id where e.void_at is null and c.counts_as = 'ads'"),
    one(`select (select coalesce(sum(monthly_fee), 0) from clients where status = 'active') fees, (select coalesce(sum(base_salary), 0) from users where active) salaries,
      (select coalesce(sum(b.amount), 0) from recurring b join categories c on c.id = b.category_id where b.active and c.kind = 'out' and c.counts_as = 'profit') bills`),
    one(`select avg(n) n from (select sum(e.amount) n from ${PROFIT} and e.kind = 'out' and e.on_date >= $1 and e.on_date < $2 group by to_char(e.on_date, 'YYYY-MM')) x`, [addMonths(now, -3), now])]);
  const cash = list.reduce((n, a) => n + a.balance, 0), held = Math.max(0, ads!.n), own = cash - held, costs = fixed!.salaries + fixed!.bills;
  return { cash, held, own, fees: fixed!.fees as number, salaries: fixed!.salaries as number, bills: fixed!.bills as number, costs, usual: (usual!.n ?? 0) as number, lasts: usual!.n && own > 0 ? own / usual!.n : null };
}

export type Note = { tone: "red" | "amber" | "green"; text: string; href: string };
/** Plain rules over the numbers. Each one says what happened and links to where it is dealt with. */
export async function notes(r: Range, cats: Row[], at: Awaited<ReturnType<typeof standing>>, owed: Row[]): Promise<Note[]> {
  const now = today(), live = r.from <= now && now <= r.end, out: Note[] = [], say = (tone: Note["tone"], text: string, href: string) => out.push({ tone, text, href });
  const [payers, late, stuck, leads, over] = await Promise.all([
    rows(`select k.name, sum(e.amount) n from entries e join categories c on c.id = e.category_id join clients k on k.id = e.client_id where e.void_at is null and c.counts_as = 'profit' and e.kind = 'in' and e.on_date between $1 and $2 group by k.id order by n desc`, [r.from, r.end]),
    rows("select k.id, k.name, count(*) n from content c join clients k on k.id = c.client_id where k.status = 'active' and c.stage <> 'published' and c.publish_on < $1 group by k.id order by n desc", [now]),
    one("select stage, count(*) n from content where stage not in ('idea','ready','published') and stage_at < now() - interval '3 days' group by stage order by n desc limit 1"),
    one("select count(*) n, coalesce(sum(value), 0) v from leads where stage not in ('won','lost') and (next_on is null or next_on < $1)", [now]),
    rows("select a.name, sum(s.spend) - a.budget n from campaigns a join campaign_stats s on s.campaign_id = a.id where a.status = 'active' and a.budget > 0 group by a.id having sum(s.spend) > a.budget order by n desc")]);
  const got = total(cats, "in"), spent = total(cats, "out"), net = got - spent, base = `/reports?month=${r.month.slice(0, 7)}${r.span > 1 ? `&span=${r.span}` : ""}&tab=`;
  if (net < 0) say(r.running ? "amber" : "red", `المصروفات أعلى من الدخل بـ ${egp(-net)}${r.running ? " لحد النهارده" : ""}.`, `${base}money`);
  else if (got && spent) say("green", `من كل 100 جنيه دخلوا، فضل ${num(Math.round((net / got) * 100))} جنيه ربح.`, `${base}money`);
  const up = cats.filter((c) => c.kind === "out" && c.was > 0 && c.n > c.was * 1.25).sort((a, b) => b.n - b.was - (a.n - a.was))[0];
  if (up && up.n - up.was >= spent * .05) say("amber", `مصروف «${up.name}» زاد ${egp(up.n - up.was)} عن الفترة اللي قبلها.`, `${base}money`);
  const paid = payers.reduce((n, p) => n + p.n, 0);
  if (payers.length > 1 && payers[0].n / paid >= .4) say("amber", `${percent(payers[0].n, paid)} من فلوس العملاء جاية من «${payers[0].name}» لوحده. لو وقف، الدخل هيتأثر جامد.`, `${base}clients`);
  if (live) {
    const old = owed.filter((i) => i.state === "late");
    if (old.length) say("red", `${bills(old.length)} فات ميعادها بإجمالي ${egp(old.reduce((n, i) => n + i.rest, 0))}. أقدمها على «${old[0].client}» من ${showDate(old[0].due_on)}.`, "/invoices");
    if (at.costs && at.fees < at.costs) say("red", `اشتراكات العملاء ${egp(at.fees)} في الشهر، والمرتبات والمصاريف الثابتة ${egp(at.costs)}. ناقص ${egp(at.costs - at.fees)} كل شهر.`, `${base}money`);
    if (at.lasts !== null && at.lasts < 2) say("red", `فلوس الشركة تكفي حوالي ${at.lasts < 1 ? "أقل من شهر" : "أقل من شهرين"} بمعدل المصروفات الحالي.`, "/finance");
    if (late.length) say("red", `${num(late.reduce((n, k) => n + k.n, 0))} محتوى فات ميعاد نشره، أكترهم عند «${late[0].name}» (${num(late[0].n)}).`, `/clients/${late[0].id}?tab=content`);
    if (stuck) say("amber", `${num(stuck.n)} محتوى واقف في مرحلة «${STAGE[stuck.stage][0]}» من أكتر من 3 أيام.`, "/content?view=board");
    if (leads!.n) say("amber", `${num(leads!.n)} عميل محتمل محتاج متابعة${leads!.v ? `، قيمتهم ${egp(leads!.v)} في الشهر` : ""}.`, "/sales");
    if (over[0]) say("red", `حملة «${over[0].name}» عدّت ميزانيتها بـ ${egp(over[0].n)}.`, "/ads");
  }
  const rank = { red: 0, amber: 1, green: 2 };
  return out.sort((a, b) => rank[a.tone] - rank[b.tone]);
}
