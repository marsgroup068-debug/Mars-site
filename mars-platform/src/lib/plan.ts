import { addDays, showDay, today } from "./dates";
import { isPlan, type Plan, type Strategy } from "./schemas";

/* The arithmetic of a plan. The AI proposes the inputs; every total people see is worked out here. */

type Scenario = Plan["sales"]["scenarios"][number];
export function salesOf(s: Scenario) {
  const online = s.orders * s.order_value;
  const buyers = Math.round((s.visits * s.visit_rate) / 100);
  const branches = buyers * s.visit_value;
  return { online, buyers, branches, total: online + branches };
}
export function investment(p: Plan) {
  const ads = p.investment.ads.reduce((n, m) => n + m.amount, 0);
  const oneTime = p.investment.one_time.reduce((n, i) => n + i.cost, 0);
  return { ads, oneTime, fee: p.fee, total: ads + oneTime + (p.fee ?? 0) };
}
/** The scenario the targets come from: the middle one. */
export const expected = (p: Plan) => p.sales.scenarios[1] ?? p.sales.scenarios[0];
export const times = (a: number, b: number) => b > 0 ? `${(a / b).toFixed(1)}x` : "—";
export function monthlySales(p: Plan) {
  const s = expected(p);
  if (!s) return [];
  const { online, branches } = salesOf(s);
  return p.sales.months.map((m) => ({ month: m.month, online: Math.round((online * m.online) / 100), branches: Math.round((branches * m.branches) / 100) }));
}

/** Whole percentages that add up to exactly 100, in the same proportions. */
export function toHundred(values: number[]): number[] {
  const clean = values.map((v) => Math.max(0, v)), sum = clean.reduce((a, b) => a + b, 0);
  if (!sum) return clean;
  const exact = clean.map((v) => (v * 100) / sum), out = exact.map(Math.floor);
  const order = exact.map((v, i) => [v - out[i]!, i] as const).sort((a, b) => b[0] - a[0]);
  for (let left = 100 - out.reduce((a, b) => a + b, 0), i = 0; left > 0; left--, i++) out[order[i]![1]]! += 1;
  return out;
}
const spread = <T, K extends keyof T>(rows: T[], key: K): T[] => {
  const shares = toHundred(rows.map((r) => r[key] as number));
  return rows.map((r, i) => ({ ...r, [key]: shares[i] }));
};
const within = (n: number, max: number) => Math.min(max, Math.max(0, n));

/** Fixes what a schema can't promise: percentages that add up, no negative amounts, weeks in order. */
export function settle(p: Plan): Plan {
  return {
    ...p,
    map: { ...p.map, points: p.map.points.map((x) => ({ ...x, x: within(x.x, 100), y: within(x.y, 100) })) },
    sales: { ...p.sales,
      scenarios: p.sales.scenarios.map((s) => ({ ...s, orders: within(s.orders, 1e7), order_value: within(s.order_value, 1e8), visits: within(s.visits, 1e7), visit_rate: within(s.visit_rate, 100), visit_value: within(s.visit_value, 1e8) })),
      months: spread(spread(p.sales.months, "online"), "branches") },
    investment: { ...p.investment, ads: p.investment.ads.map((m) => ({ ...m, amount: within(m.amount, 1e9) })), one_time: p.investment.one_time.map((m) => ({ ...m, cost: within(m.cost, 1e9) })) },
    pillars: spread(p.pillars, "percent"),
    weeks: [...p.weeks].sort((a, b) => a.week - b.week),
    ads: { ...p.ads, split: spread(p.ads.split, "percent"), funnel: p.ads.funnel.map((f) => { const [see, think, act] = toHundred([f.see, f.think, f.do]); return { ...f, see: see!, think: think!, do: act! }; }) },
  };
}

/** The package decides how many reels and designs there are. The plan only splits the designs. */
export function fixMix(mix: Plan["content"]["mix"], posts: number, reels: number): Plan["content"]["mix"] {
  const count = (f: string) => mix.filter((m) => m.format === f).reduce((n, m) => n + Math.max(0, m.count), 0);
  const designs = posts - reels, asked = count("تصميم") + count("كاروسيل");
  const carousels = asked ? Math.round((designs * count("كاروسيل")) / asked) : 0;
  return ([["ريل", reels], ["تصميم", designs - carousels], ["كاروسيل", carousels]] as const).filter(([, n]) => n > 0).map(([format, n]) => ({ format, count: n }));
}

/** Week 0 is the seven days before the first post; weeks 1 to 13 cover the 90 days. */
export function weekRange(start: string, from: number, to = from): string {
  const first = addDays(start, (from - 1) * 7), last = addDays(start, Math.min(89, to * 7 - 1));
  return `${showDay(first)} – ${showDay(last)}`;
}
export const phaseOf = (p: Plan, week: number) => p.phases.findIndex((x) => week >= x.from_week && week <= x.to_week);
/** First publishing day for a plan written today: a week to review it, then a week to prepare. */
export const firstDay = (chosen: string | null) => chosen ?? addDays(today(), 14);

/** What writers and the account manager need, without the full market study. */
export function essentials(s: Strategy) {
  if (!isPlan(s)) return s;
  const { headline, summary, decision, seasons, gaps, positioning, personas, idea, phases, goals, assumptions, content, pillars, channels, reels, weeks, ads, influencers, branches, next_steps, shoots, start } = s;
  const e = expected(s);
  return { headline, summary, decision, seasons, gaps, positioning, personas, idea, phases, goals, assumptions, content, pillars, channels, reels, weeks, ads, influencers, branches, next_steps, shoots, start,
    targets_90_days: e && { orders: e.orders, visits: e.visits, sales: salesOf(e).total, currency: s.currency }, investment_90_days: investment(s) };
}

// ---------- Calendar ----------

const hijri = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", timeZone: "UTC" });
const ISLAMIC: Record<string, string> = { "9/1": "بداية رمضان", "10/1": "عيد الفطر", "12/10": "عيد الأضحى", "1/1": "رأس السنة الهجرية", "3/12": "المولد النبوي" };
const FIXED: Record<string, string> = { "01-01": "رأس السنة", "01-07": "عيد الميلاد المجيد", "02-14": "عيد الحب", "03-08": "يوم المرأة العالمي", "03-21": "عيد الأم", "05-01": "عيد العمال", "06-20": "بداية الصيف", "09-15": "العودة للمدارس", "11-11": "تخفيضات 11.11" };

/** Occasions between two days. Islamic dates are calculated, so they may move by a day with the moon sighting. */
export function occasions(from: string, days: number): { date: string; name: string }[] {
  const out: { date: string; name: string }[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i), at = new Date(`${date}T00:00:00Z`);
    const parts = Object.fromEntries(hijri.formatToParts(at).map((x) => [x.type, x.value]));
    const islamic = ISLAMIC[`${parts.month}/${parts.day}`], fixed = FIXED[date.slice(5)];
    if (islamic) out.push({ date, name: `${islamic} (فلكيا)` });
    if (fixed) out.push({ date, name: fixed });
    if (at.getUTCMonth() === 10 && at.getUTCDay() === 5 && at.getUTCDate() >= 23 && at.getUTCDate() <= 29) out.push({ date, name: "الجمعة البيضاء" });
  }
  return out;
}
