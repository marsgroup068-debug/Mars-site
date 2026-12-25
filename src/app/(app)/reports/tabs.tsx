import Link from "next/link";
import type { ReactNode } from "react";
import { BarChart, More } from "@/components/client";
import { Empty, Panel, Stat, Tag, Who } from "@/components/ui";
import { one, type Row, rows } from "@/lib/db";
import { bills, byCategory, byMonth, CAIRO, monthly, notes, percent, PROFIT, type Range, standing, total, unpaid } from "@/lib/reports";
import { addMonths, CAMPAIGN, count, daysBetween, egp, FORMAT, GOAL, LEAD, ltr, monthOf, num, PLATFORM, showMonth, STAGE, STAGES, today } from "@/lib/words";

const days = (n: number | null) => n === null ? "-" : n < 1 ? "أقل من يوم" : count(Math.round(n), "يوم", "يومين", "أيام");
/** Change since the stretch before. `down` marks numbers that are better when they fall; `flat` ones are neither good nor bad. */
const Than = ({ now, was, down, flat }: { now: number; was: number; down?: boolean; flat?: boolean }) => {
  if (was <= 0) return null;
  const d = Math.round(((now - was) / was) * 100);
  return d ? <span className="than" data-tone={flat ? undefined : d > 0 !== !!down ? "green" : "red"}>{d > 0 ? "زاد" : "قل"} {ltr(`${Math.abs(d)}%`)}</span> : <span className="than">زي اللي قبلها</span>;
};
const Shares = ({ list, k, empty = "مفيش." }: { list: { name: ReactNode; n: number; text?: ReactNode; note?: ReactNode; id: string | number }[]; k?: string; empty?: string }) => {
  const top = Math.max(1, ...list.map((x) => x.n));
  return list.length ? <ul className="shares">{list.map((x) => <li key={x.id}><span>{x.name}{x.note && <small>{x.note}</small>}</span><b>{x.text ?? egp(x.n)}</b><i data-k={k} style={{ width: `${(x.n / top) * 100}%` }} /></li>)}</ul> : <p className="hint">{empty}</p>;
};
/** Rows of plain cells. The first column names the row; the rest carry their heading on a phone. */
const Grid = ({ heads, list }: { heads: string[]; list: { id: string | number; cells: ReactNode[] }[] }) => <div className="table flat"><table><thead><tr>{heads.map((h) => <th key={h}>{h}</th>)}</tr></thead>
  <tbody>{list.map((r) => <tr key={r.id}>{r.cells.map((c, i) => <td key={i} data-l={i ? heads[i] : undefined} className={i ? "n" : undefined}>{c}</td>)}</tr>)}</tbody></table></div>;
const Red = ({ on, children }: { on: boolean; children: ReactNode }) => <b data-tone={on ? "red" : undefined}>{children}</b>;
const inOut = [{ name: "دخل", tone: "in" }, { name: "مصروفات", tone: "out" }] as const;

export async function Overview({ r }: { r: Range }) {
  const [cats, months, at, owed] = await Promise.all([byCategory(r), monthly(r), standing(), unpaid()]), list = await notes(r, cats, at, owed);
  const got = total(cats, "in"), spent = total(cats, "out"), was = total(cats, "in", "was"), wasSpent = total(cats, "out", "was"), net = got - spent, rest = owed.reduce((n, i) => n + i.rest, 0), next = at.fees - at.costs;
  const table = byMonth(r, months, ["got", "spent"]);
  return <><div className="stats"><Stat label="الدخل" value={egp(got)} note={<Than now={got} was={was} />} /><Stat label="المصروفات" value={egp(spent)} note={<Than now={spent} was={wasSpent} down />} />
      <Stat label="صافي الربح" value={egp(net)} tone={net < 0 ? "red" : net ? "green" : undefined} note={got ? <>{percent(net, got)} من الدخل</> : undefined} />
      <Stat label="لينا عند العملاء" value={egp(rest)} note="دلوقتي" href="/invoices" /><Stat label="فلوس الشركة" value={egp(at.own)} tone={at.own < 0 ? "red" : undefined} note={at.lasts !== null ? `تكفي حوالي ${at.lasts < 1 ? "أقل من شهر" : count(Math.floor(at.lasts), "شهر", "شهرين", "شهور")}` : "دلوقتي"} href="/finance" /></div>
    <Panel title="أهم اللي محتاج تعرفه">{list.length ? <ul className="notes">{list.map((n) => <li key={n.text} data-tone={n.tone}><Link href={n.href}>{n.text}</Link></li>)}</ul> : <p className="hint">لسه مفيش أرقام كفاية. كل ما تسجل شغل وفلوس، الملاحظات هتظهر هنا لوحدها.</p>}</Panel>
    <Panel title="الدخل والمصروفات شهر بشهر">{months.length ? <><BarChart data={table} series={[...inOut]} diff="الصافي" />
      <More label="الأرقام في جدول"><Grid heads={["الشهر", "الدخل", "المصروفات", "الصافي", "نسبة الربح"]} list={table.map((m) => ({ id: m.label, cells: [m.label, egp(m.values[0]), egp(m.values[1]), <Red key="n" on={m.values[0] < m.values[1]}>{egp(m.values[0] - m.values[1])}</Red>, m.values[0] ? percent(m.values[0] - m.values[1], m.values[0]) : "-"] }))} /></More></> : <Empty title="مفيش حركات في الفترة دي" />}</Panel>
    <Panel title={`المتوقع في ${showMonth(addMonths(monthOf(today()), 1))}`}><dl className="slip"><div><dt>اشتراكات العملاء الشغالين</dt><dd>{egp(at.fees)}</dd></div><div><dt>المرتبات الأساسية</dt><dd>- {egp(at.salaries)}</dd></div><div><dt>المصاريف الشهرية الثابتة</dt><dd>- {egp(at.bills)}</dd></div><div className="big"><dt>المتبقي</dt><dd data-tone={next < 0 ? "red" : undefined}>{egp(next)}</dd></div></dl>
      <p className="hint">لو كل عميل دفع اشتراكه، ومن غير أي مصروف أو دخل إضافي.</p></Panel></>;
}

export async function Money({ r }: { r: Range }) {
  const [cats, months, cash, bill, speed, owed] = await Promise.all([byCategory(r), monthly(r),
    rows(`select to_char(m, 'YYYY-MM-DD') m, (select coalesce(sum(opening), 0) from accounts) + (select coalesce(sum(case kind when 'in' then amount when 'out' then -amount else 0 end), 0) from entries where void_at is null and on_date < m + interval '1 month') n
      from generate_series($1::date, $2::date, interval '1 month') m where m <= $3::date and exists (select 1 from entries where void_at is null and on_date < m + interval '1 month')`, [r.first, r.month, today()]),
    one("select coalesce(sum(i.total), 0) n, coalesce(sum((select sum(amount) from entries where invoice_id = i.id and void_at is null)), 0) paid from invoices i where void_at is null and issue_on between $1 and $2", [r.from, r.end]),
    one("select avg(p.last - i.issue_on) n from invoices i join lateral (select max(on_date) last, sum(amount) paid from entries where invoice_id = i.id and void_at is null) p on p.paid >= i.total where i.void_at is null and p.last between $1 and $2", [r.from, r.end]), unpaid()]);
  const got = total(cats, "in"), spent = total(cats, "out"), pay = cats.filter((c) => ["salaries", "advances"].includes(c.code)).reduce((n, c) => n + c.n, 0), net = got - spent;
  const ages = ([["لسه ميعادها ماجاش", -1e6, 0], ["متأخرة لحد 30 يوم", 1, 30], ["من 31 لـ 60 يوم", 31, 60], ["أكتر من 60 يوم", 61, 1e6]] as const).map(([name, a, b]) => { const l = owed.filter((i) => { const d = daysBetween(i.due_on, today()); return d >= a && d <= b; }); return { id: name, name, n: l.reduce((n, i) => n + i.rest, 0), note: l.length ? bills(l.length) : "" }; }).filter((a) => a.n);
  const Side = ({ k, title }: { k: "in" | "out"; title: string }) => { const l = cats.filter((c) => c.kind === k), sum = total(cats, k); return <Panel title={title}><Shares k={k} empty="مفيش في الفترة دي." list={l.filter((c) => c.n).map((c) => ({ id: c.name, name: c.name, n: c.n, note: <>{percent(c.n, sum)} من الإجمالي{c.was > 0 && <>، <Than now={c.n} was={c.was} down={k === "out"} /></>}</> }))} />{!!sum && <p className="total">الإجمالي <b>{egp(sum)}</b></p>}</Panel>; };
  return <><div className="stats"><Stat label="صافي الربح" value={egp(net)} tone={net < 0 ? "red" : net ? "green" : undefined} note={<Than now={net} was={total(cats, "in", "was") - total(cats, "out", "was")} />} /><Stat label="فواتير اتعملت" value={egp(bill!.n)} note={bill!.n ? <>اتحصّل منها {percent(bill!.paid, bill!.n)}</> : undefined} />
      <Stat label="العميل بيدفع بعد" value={days(speed!.n)} note="من تاريخ الفاتورة، في المتوسط" /><Stat label="المرتبات والسلف" value={got ? percent(pay, got) : egp(pay)} note={got ? <>من الدخل، {egp(pay)}</> : undefined} /></div>
    <Panel title="الدخل والمصروفات شهر بشهر">{months.length ? <BarChart data={byMonth(r, months, ["got", "spent"])} series={[...inOut]} diff="الصافي" /> : <Empty title="مفيش حركات في الفترة دي" />}</Panel>
    <div className="halves"><div><Side k="in" title="الدخل جاي منين" /><Panel title="فلوس لسه عند العملاء" action={<Link href="/invoices">الفواتير</Link>}><Shares k="out" list={ages} empty="مفيش فواتير مستنية دفع." />{!!ages.length && <p className="total">الإجمالي دلوقتي <b>{egp(ages.reduce((n, a) => n + a.n, 0))}</b></p>}</Panel></div><Side k="out" title="المصروفات رايحة فين" /></div>
    <Panel title="رصيد الخزن آخر كل شهر">{cash.length ? <BarChart data={byMonth({ ...r, months: r.months.filter((m) => cash.some((c) => c.m === m)) }, cash, ["n"])} series={[{ name: "الرصيد", tone: "in" }]} /> : <p className="hint">هيظهر بعد أول حركة.</p>}<p className="hint">شامل فلوس إعلانات العملاء اللي معاك.</p></Panel></>;
}

export async function Clients({ r }: { r: Range }) {
  const list = await rows(`select k.id, k.name, k.status, k.monthly_fee fee, coalesce(e.got, 0) got, coalesce(e.was, 0) was, coalesce(e.spent, 0) spent, coalesce(i.rest, 0) rest, coalesce(p.planned, 0) planned, coalesce(p.done, 0) done, coalesce(p.late, 0) late,
      ${CAIRO("k.created_at")} joined from clients k
    left join lateral (select sum(e.amount) filter (where e.kind = 'in' and e.on_date >= $1) got, sum(e.amount) filter (where e.kind = 'in' and e.on_date <= $4) was, sum(e.amount) filter (where e.kind = 'out' and e.on_date >= $1) spent from ${PROFIT} and e.client_id = k.id and (e.on_date between $1 and $2 or e.on_date between $3 and $4)) e on true
    left join lateral (select sum(i.total - coalesce((select sum(amount) from entries where invoice_id = i.id and void_at is null), 0)) rest from invoices i where i.client_id = k.id and i.void_at is null) i on true
    left join lateral (select count(*) planned, count(*) filter (where stage = 'published') done, count(*) filter (where stage <> 'published' and publish_on < $5) late from content where client_id = k.id and month between $1 and $2) p on true
    where k.status <> 'ended' or e.got > 0 or e.spent > 0 or p.planned > 0 order by got desc, k.monthly_fee desc, k.name`, [r.from, r.end, r.before, r.beforeEnd, today()]);
  if (!list.length) return <Panel><Empty title="لسه مفيش عملاء"><Link className="btn" href="/clients">ضيف أول عميل</Link></Empty></Panel>;
  const sum = (k: string) => list.reduce((n, x) => n + x[k], 0), got = sum("got"), payers = list.filter((k) => k.got > 0), active = list.filter((k) => k.status === "active"), joined = list.filter((k) => k.joined >= r.from && k.joined <= r.end).length;
  return <><div className="stats"><Stat label="عملاء شغالين معاهم" value={num(active.length)} note={joined ? `اتضاف ${num(joined)} في الفترة` : undefined} /><Stat label="متوسط الاشتراك" value={active.length ? egp(active.reduce((n, k) => n + k.fee, 0) / active.length) : "-"} note="في الشهر" />
      <Stat label="أكبر عميل" value={got ? percent(payers[0].got, got) : "-"} note={got ? `من دخل العملاء، ${payers[0].name}` : undefined} /><Stat label="المحتوى اللي اتسلّم" value={sum("planned") ? percent(sum("done"), sum("planned")) : "-"} note={sum("planned") ? `${num(sum("done"))} من ${num(sum("planned"))}` : undefined} /></div>
    <Panel title="مين بيدخّل أكتر"><Shares k="in" empty="مفيش مدفوعات من عملاء في الفترة دي." list={payers.map((k) => ({ id: k.id, name: k.name, n: k.got, note: <>{percent(k.got, got)} من دخل العملاء{k.was > 0 && <>، <Than now={k.got} was={k.was} /></>}</> }))} /></Panel>
    <Panel title="كل عميل بالأرقام"><Grid heads={["العميل", "دفع", "صرفنا عليه", "الصافي", "عليه دلوقتي", "المحتوى", "متأخر"]} list={list.map((k) => ({ id: k.id, cells: [<Link key="k" href={`/clients/${k.id}`}>{k.name}</Link>, egp(k.got), egp(k.spent), <Red key="n" on={k.got < k.spent}>{egp(k.got - k.spent)}</Red>, <Red key="r" on={k.rest > 0}>{k.rest > 0 ? egp(k.rest) : "-"}</Red>, k.planned ? `${num(k.done)} من ${num(k.planned)}` : "-", <Red key="l" on={k.late > 0}>{k.late ? num(k.late) : "-"}</Red>] }))} />
      <p className="hint">«صرفنا عليه» هي المصروفات اللي ربطتها بالعميل بس، من غير المرتبات.</p></Panel></>;
}

export async function Work({ r }: { r: Range }) {
  const [months, sums, tasks, stuck, formats, people] = await Promise.all([
    rows("select to_char(published_on, 'YYYY-MM') || '-01' m, count(*) n from content where stage = 'published' and published_on between $1 and $2 group by 1", [r.first, r.end]),
    one(`select count(*) filter (where published_on >= $1) n, count(*) filter (where published_on <= $4) was, count(*) filter (where published_on >= $1 and publish_on is not null) dated, count(*) filter (where published_on >= $1 and published_on <= publish_on) ontime,
      avg(published_on - ${CAIRO("created_at")}) filter (where published_on >= $1) took from content where stage = 'published' and (published_on between $1 and $2 or published_on between $3 and $4)`, [r.from, r.end, r.before, r.beforeEnd]),
    one(`select count(*) filter (where d >= $1) n, count(*) filter (where d <= $4) was, count(*) filter (where d >= $1 and due_on is not null) dated, count(*) filter (where d >= $1 and d <= due_on) ontime from (select ${CAIRO("done_at")} d, due_on from tasks where status = 'done') t where d between $1 and $2 or d between $3 and $4`, [r.from, r.end, r.before, r.beforeEnd]),
    rows("select stage, count(*) n, avg(extract(epoch from now() - stage_at) / 86400) wait, count(*) filter (where publish_on < $1) late from content where stage <> 'published' group by stage", [today()]),
    rows("select format, count(*) n from content where stage = 'published' and published_on between $1 and $2 group by 1 order by n desc", [r.from, r.end]),
    rows(`select u.id, u.name, u.color, coalesce(t.done, 0) done, coalesce(t.dated, 0) dated, coalesce(t.ontime, 0) ontime, coalesce(o.open, 0) open, coalesce(o.late, 0) late, c.wrote, c.made, (select count(*) from shoots s where u.id = any(s.crew) and s.status = 'done' and s.on_date between $1 and $2) shoots from users u
      left join lateral (select count(*) done, count(*) filter (where due_on is not null) dated, count(*) filter (where ${CAIRO("done_at")} <= due_on) ontime from tasks where assignee_id = u.id and status = 'done' and ${CAIRO("done_at")} between $1 and $2) t on true
      left join lateral (select count(*) open, count(*) filter (where due_on < $3) late from tasks where assignee_id = u.id and status <> 'done') o on true
      left join lateral (select count(*) filter (where writer_id = u.id) wrote, count(*) filter (where maker_id = u.id) made from content where stage = 'published' and published_on between $1 and $2) c on true where u.active order by u.id`, [r.from, r.end, today()])]);
  const at = STAGES.flatMap((s) => stuck.filter((x) => x.stage === s));
  return <><div className="stats"><Stat label="محتوى اتنشر" value={num(sums!.n)} note={<Than now={sums!.n} was={sums!.was} />} /><Stat label="اتنشر في ميعاده" value={sums!.dated ? percent(sums!.ontime, sums!.dated) : "-"} note={sums!.dated ? `${num(sums!.ontime)} من ${num(sums!.dated)}` : undefined} /><Stat label="المحتوى بياخد" value={days(sums!.took)} note="من يوم ما اتضاف لحد النشر" />
      <Stat label="مهام خلصت" value={num(tasks!.n)} note={<Than now={tasks!.n} was={tasks!.was} />} /><Stat label="خلصت في ميعادها" value={tasks!.dated ? percent(tasks!.ontime, tasks!.dated) : "-"} note={tasks!.dated ? `${num(tasks!.ontime)} من ${num(tasks!.dated)}` : undefined} /></div>
    <Panel title="المحتوى اللي اتنشر شهر بشهر">{months.length ? <BarChart data={byMonth(r, months, ["n"])} series={[{ name: "محتوى", tone: "in" }]} unit="محتوى" /> : <Empty title="مفيش محتوى اتنشر في الفترة دي" />}</Panel>
    <div className="halves"><Panel title="الشغل واقف فين دلوقتي" action={<Link href="/content?view=board">المراحل</Link>}><Shares k="in" empty="مفيش محتوى شغالين عليه دلوقتي." list={at.map((s) => ({ id: s.stage, name: STAGE[s.stage][0], n: s.n, text: num(s.n), note: <>بقاله {days(s.wait)} في المتوسط{!!s.late && <>، <span className="than" data-tone="red">{num(s.late)} فات ميعاده</span></>}</> }))} /></Panel>
      <Panel title="نوع المحتوى اللي اتنشر"><Shares k="in" empty="مفيش محتوى اتنشر في الفترة دي." list={formats.map((f) => ({ id: f.format, name: FORMAT[f.format], n: f.n, text: num(f.n), note: <>{percent(f.n, sums!.n)}</> }))} /></Panel></div>
    <Panel title="الفريق"><Grid heads={["الاسم", "مهام خلصت", "في ميعادها", "محتوى كتبه", "محتوى نفذه", "تصوير", "مهام مفتوحة", "متأخر دلوقتي"]} list={people.map((p) => ({ id: p.id, cells: [<Who key="w" name={p.name} color={p.color} />, num(p.done), p.dated ? percent(p.ontime, p.dated) : "-", num(p.wrote), num(p.made), num(p.shoots), num(p.open), <Red key="l" on={p.late > 0}>{num(p.late)}</Red>] }))} />
      <p className="hint">الكتابة والتنفيذ محسوبين على المحتوى اللي اتنشر فعلًا.</p></Panel></>;
}

export async function Ads({ r }: { r: Range }) {
  const [list, months, was] = await Promise.all([
    rows("select a.id, a.name, a.platform, a.goal, a.status, a.budget, k.name client, sum(s.spend) spend, sum(s.results) results, sum(s.reach) reach, (select sum(spend) from campaign_stats where campaign_id = a.id) ever from campaigns a join clients k on k.id = a.client_id join campaign_stats s on s.campaign_id = a.id and s.on_date between $1 and $2 group by a.id, k.name order by spend desc", [r.from, r.end]),
    rows("select to_char(on_date, 'YYYY-MM') || '-01' m, sum(spend) n from campaign_stats where on_date between $1 and $2 group by 1", [r.first, r.end]),
    one("select coalesce(sum(spend), 0) spend, coalesce(sum(reach), 0) reach from campaign_stats where on_date between $1 and $2", [r.before, r.beforeEnd])]);
  if (!list.length && !months.length) return <Panel><Empty title="مفيش أرقام إعلانات في الفترة دي"><p>سجّل صرف ونتائج كل حملة من صفحة الإعلانات، والتحليل هيظهر هنا.</p><Link className="btn" href="/ads">الإعلانات</Link></Empty></Panel>;
  // Results of different goals are different things, so cost per result is only ever worked out inside one goal.
  const by = (key: "goal" | "platform") => [...new Set(list.map((c) => c[key] as string))].map((k) => { const l = list.filter((c) => c[key] === k), s = (f: string) => l.reduce((n, c) => n + c[f], 0); return { k, n: l.length, spend: s("spend"), results: s("results"), reach: s("reach") }; }).sort((a, b) => b.spend - a.spend);
  const goals = by("goal"), sum = (f: string) => list.reduce((n, c) => n + c[f], 0), each = (c: { spend: number; results: number }) => (c.results ? c.spend / c.results : null);
  const against = (c: Row) => { const g = goals.find((x) => x.k === c.goal)!, mine = each(c as never), all = each(g); if (g.n < 2 || !all) return "-"; if (mine === null) return <Red on>من غير نتايج</Red>; const d = Math.round((mine / all - 1) * 100); return Math.abs(d) < 5 ? "زي المتوسط" : <b data-tone={d > 0 ? "red" : "green"}>{d > 0 ? "أغلى" : "أرخص"} {ltr(`${Math.abs(d)}%`)}</b>; };
  return <><div className="stats"><Stat label="صرف الإعلانات" value={egp(sum("spend"))} note={<Than now={sum("spend")} was={was!.spend} flat />} /><Stat label="الوصول" value={num(sum("reach"))} note={<Than now={sum("reach")} was={was!.reach} />} /><Stat label="حملات اشتغلت" value={num(list.length)} /><Stat label="تكلفة الألف وصول" value={sum("reach") ? egp((sum("spend") / sum("reach")) * 1000) : "-"} /></div>
    <Panel title="الصرف شهر بشهر"><BarChart data={byMonth(r, months, ["n"])} series={[{ name: "الصرف", tone: "in" }]} /></Panel>
    <div className="halves"><Panel title="تكلفة النتيجة حسب الهدف">{goals.length ? <Grid heads={["الهدف", "الصرف", "النتائج", "تكلفة النتيجة"]} list={goals.map((g) => ({ id: g.k, cells: [GOAL[g.k], egp(g.spend), num(g.results), <b key="b">{each(g) === null ? "-" : egp(each(g)!)}</b>] }))} /> : <p className="hint">مفيش.</p>}</Panel>
      <Panel title="الصرف على كل منصة"><Shares k="in" list={by("platform").map((p) => ({ id: p.k, name: PLATFORM[p.k], n: p.spend, note: <>{percent(p.spend, sum("spend") || 1)} من الصرف</> }))} /></Panel></div>
    {!!list.length && <Panel title="الحملات"><Grid heads={["الحملة", "الحالة", "الصرف", "النتائج", "تكلفة النتيجة", "مقارنة بنفس الهدف", "من الميزانية"]} list={list.map((c) => ({ id: c.id, cells: [<span key="c">{c.name}<small>{c.client}، {PLATFORM[c.platform]}، {GOAL[c.goal]}</small></span>, <Tag key="t" of={CAMPAIGN} k={c.status} />, egp(c.spend), num(c.results), each(c as never) === null ? "-" : egp(each(c as never)!), against(c), c.budget ? <Red key="r" on={c.ever > c.budget}>{percent(c.ever, c.budget)}</Red> : "-"] }))} /></Panel>}</>;
}

export async function Sales({ r }: { r: Range }) {
  const at = CAIRO("stage_at"), made = CAIRO("created_at"), [open, sums, sources, reasons, months] = await Promise.all([
    rows("select stage, count(*) n, sum(value) v from leads where stage not in ('won','lost') group by stage"),
    one(`select count(*) filter (where ${made} between $1 and $2) n, count(*) filter (where ${made} between $3 and $4) was, count(*) filter (where stage = 'won' and ${at} between $1 and $2) won, count(*) filter (where stage = 'lost' and ${at} between $1 and $2) lost,
      coalesce(sum(value) filter (where stage = 'won' and ${at} between $1 and $2), 0) v, avg(${at} - ${made}) filter (where stage = 'won' and ${at} between $1 and $2) took from leads`, [r.from, r.end, r.before, r.beforeEnd]),
    rows(`select coalesce(nullif(trim(source), ''), 'مش مكتوب') name, count(*) n, count(*) filter (where stage = 'won') won, count(*) filter (where stage = 'lost') lost, coalesce(sum(value) filter (where stage = 'won'), 0) v from leads where ${made} between $1 and $2 group by 1 order by won desc, n desc`, [r.from, r.end]),
    rows(`select coalesce(nullif(trim(lost_reason), ''), 'مش مكتوب') name, count(*) n from leads where stage = 'lost' and ${at} between $1 and $2 group by 1 order by n desc limit 8`, [r.from, r.end]),
    rows(`select m, sum(a)::int a, sum(b)::int b from (select to_char(${made}, 'YYYY-MM') || '-01' m, 1 a, 0 b from leads union all select to_char(${at}, 'YYYY-MM') || '-01', 0, 1 from leads where stage = 'won') x where m between $1 and $2 group by m`, [r.first, r.end])]);
  if (!open.length && !months.length) return <Panel><Empty title="لسه مفيش عملاء محتملين"><p>سجّل كل حد بيسأل عن خدماتك ومصدره، عشان تعرف بيجولك منين وكام واحد بيتعاقد.</p><Link className="btn" href="/sales">المبيعات</Link></Empty></Panel>;
  const closed = sums!.won + sums!.lost, stages = Object.keys(LEAD).flatMap((s) => open.filter((x) => x.stage === s));
  return <><div className="stats"><Stat label="عملاء محتملين جداد" value={num(sums!.n)} note={<Than now={sums!.n} was={sums!.was} />} /><Stat label="اتعاقدوا" value={num(sums!.won)} note={sums!.v ? <>{egp(sums!.v)} في الشهر</> : undefined} /><Stat label="نسبة التعاقد" value={closed ? percent(sums!.won, closed) : "-"} note={closed ? `من ${num(closed)} اتحسم أمرهم` : undefined} />
      <Stat label="التعاقد بياخد" value={days(sums!.took)} note="من أول تواصل" /><Stat label="لسه في الطريق" value={egp(open.reduce((n, s) => n + s.v, 0))} note="في الشهر، لو كلهم اتعاقدوا" href="/sales" /></div>
    <Panel title="اللي سألوا واللي اتعاقدوا">{months.length ? <BarChart data={byMonth(r, months, ["a", "b"])} series={[{ name: "جداد", tone: "in" }, { name: "اتعاقدوا", tone: "won" }]} unit="عميل" /> : <Empty title="مفيش حركة في الفترة دي" />}</Panel>
    <div className="halves"><Panel title="واقفين فين دلوقتي"><Shares k="in" empty="مفيش حد في الطريق." list={stages.map((s) => ({ id: s.stage, name: LEAD[s.stage][0], n: s.n, text: num(s.n), note: s.v ? <>{egp(s.v)} في الشهر</> : undefined }))} /></Panel>
      <Panel title="اللي ماكملش، ليه؟"><Shares k="out" empty="محدش رفض في الفترة دي." list={reasons.map((x) => ({ id: x.name, name: x.name, n: x.n, text: num(x.n) }))} /></Panel></div>
    {!!sources.length && <Panel title="بيجولك منين"><Grid heads={["المصدر", "جداد", "اتعاقدوا", "ماكملوش", "نسبة التعاقد", "قيمة الاشتراكات"]} list={sources.map((s) => ({ id: s.name, cells: [s.name, num(s.n), num(s.won), num(s.lost), s.won + s.lost ? percent(s.won, s.won + s.lost) : "-", s.v ? egp(s.v) : "-"] }))} /></Panel>}</>;
}
