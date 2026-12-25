/** Labels, lists, dates and numbers used on both the server and the browser. */
export type Tone = "grey" | "blue" | "amber" | "violet" | "green" | "red" | "ink";
type Words = Record<string, readonly [label: string, tone: Tone]>;

export const PERMS = {
  all_work: ["يشوف شغل الفريق كله", "من غيرها بيشوف شغله هو بس"],
  approve: ["يراجع ويعتمد الشغل", "المحتوى والمهام اللي محتاجة مراجعة"],
  clients: ["يضيف ويعدّل العملاء والعقود", "من غير ما يشوف قيمة الاشتراك"],
  sales: ["المبيعات", "العملاء المحتملين ومتابعتهم"],
  ads: ["الإعلانات", "الحملات والصرف والنتائج"],
  finance: ["الحسابات والفواتير والتحليلات", "كل فلوس الشركة"],
  hr: ["المرتبات والإجازات", "مرتبات الفريق كله"],
} as const;
export type Perm = keyof typeof PERMS;
export type User = { id: number; name: string; username: string; role: "owner" | "staff"; title: string; perms: string[]; color: number };
export const can = (u: { role: string; perms: string[] }, p: Perm) => u.role === "owner" || u.perms.includes(p);

export const TASK: Words = { todo: ["لسه", "grey"], doing: ["شغالين عليها", "blue"], review: ["مستنية مراجعة", "amber"], done: ["خلصت", "green"] };
export const PRIORITY: Words = { urgent: ["عاجلة", "red"], high: ["مهمة", "amber"], normal: ["عادية", "grey"], low: ["مش مستعجلة", "grey"] };
export const STAGE: Words = {
  idea: ["فكرة", "grey"], script: ["كتابة", "blue"], shoot: ["تصوير", "violet"], make: ["تنفيذ", "violet"], review: ["مراجعة داخلية", "amber"],
  client: ["عند العميل", "amber"], ready: ["جاهز للنشر", "ink"], published: ["اتنشر", "green"],
};
export const STAGES = Object.keys(STAGE);
export const FORMAT: Record<string, string> = { reel: "ريل", post: "بوست", carousel: "كاروسيل", story: "ستوري" };
export const MAKES: Record<string, string> = { ...FORMAT, shoot: "جلسة تصوير", task: "مهمة شهرية" };
export const PLATFORM: Record<string, string> = { facebook: "فيسبوك", instagram: "إنستجرام", tiktok: "تيك توك", snapchat: "سناب شات", youtube: "يوتيوب", linkedin: "لينكدإن", x: "إكس", google: "جوجل" };
export const CLIENT: Words = { active: ["شغالين معاه", "green"], paused: ["متوقف مؤقتًا", "amber"], ended: ["انتهى", "grey"] };
export const SHOOT: Words = { planned: ["متحدد", "blue"], done: ["اتصور", "green"], cancelled: ["اتلغى", "grey"] };
export const LEAD: Words = { new: ["جديد", "blue"], talking: ["بنتكلم", "violet"], meeting: ["ميتنج", "violet"], offer: ["عرض سعر", "amber"], won: ["اتعاقد", "green"], lost: ["ماكملش", "grey"] };
export const CAMPAIGN: Words = { active: ["شغالة", "green"], paused: ["متوقفة", "amber"], ended: ["خلصت", "grey"] };
export const GOAL: Record<string, string> = { messages: "رسائل", leads: "بيانات عملاء", sales: "مبيعات", traffic: "زيارات", awareness: "وصول", engagement: "تفاعل", views: "مشاهدات" };
export const LEAVE: Record<string, string> = { annual: "اعتيادي", casual: "عارضة", sick: "مرضي", unpaid: "من غير مرتب" };
export const LEAVE_STATUS: Words = { pending: ["مستني رد", "amber"], approved: ["موافقة", "green"], rejected: ["مرفوضة", "red"] };
export const INVOICE: Words = { paid: ["مدفوعة", "green"], part: ["مدفوع جزء", "blue"], late: ["متأخرة", "red"], open: ["مستحقة", "amber"], void: ["ملغية", "grey"] };

/** The stages a piece really goes through: only reels are filmed. */
export const pathOf = (format: string) => STAGES.filter((s) => s !== "shoot" || format === "reel");
export const nextStage = (format: string, stage: string) => { const p = pathOf(format); return p[p.indexOf(stage) + 1]; };

// ---------- Dates (always "YYYY-MM-DD", Cairo time) ----------
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
export const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
export const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const monthOf = (d: string) => `${d.slice(0, 7)}-01`;
export const addMonths = (m: string, n: number) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 10);
export const monthEnd = (m: string) => addDays(addMonths(m, 1), -1);
/** A month from the address bar ("2026-12"), or this month. */
export const pickMonth = (v: unknown) => (typeof v === "string" && isDate(`${v}-01`) ? `${v}-01` : monthOf(today()));
const fmt = (o: Intl.DateTimeFormatOptions, tz = "UTC") => new Intl.DateTimeFormat("ar-EG-u-nu-latn", { timeZone: tz, ...o });
export const showMonth = (m: string) => fmt({ month: "long", year: "numeric" }).format(new Date(m));
export const shortMonth = (m: string) => fmt({ month: "short" }).format(new Date(m));
export const showDate = (d: string) => fmt({ day: "numeric", month: "long", ...(d.slice(0, 4) !== today().slice(0, 4) && { year: "numeric" }) }).format(new Date(d));
export const showDay = (d: string) => fmt({ weekday: "long", day: "numeric", month: "long" }).format(new Date(d));
export const showStamp = (d: Date) => fmt({ day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }, "Africa/Cairo").format(d);
export const showTime = (t: string) => fmt({ hour: "numeric", minute: "2-digit" }).format(new Date(`2000-01-01T${t.slice(0, 5)}Z`));
/** "النهارده", "بكرة", "متأخر 3 أيام", or the date. */
export function due(d: string) {
  const n = daysBetween(today(), d);
  return n === 0 ? "النهارده" : n === 1 ? "بكرة" : n === -1 ? "كان امبارح" : n < 0 ? `متأخر ${count(-n, "يوم", "يومين", "أيام")}` : showDate(d);
}
export const count = (n: number, single: string, dual: string, plural: string) => (n === 1 ? `${single} واحد` : n === 2 ? dual : `${num(n)} ${n >= 3 && n <= 10 ? plural : single}`);
export const num = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);
/** Keeps "2026-001", "1/3" and "-500" in reading order inside Arabic text. */
export const ltr = (s: string | number) => `\u2066${s}\u2069`;
export const egp = (n: number) => { const s = num(Math.round(n * 100) / 100); return `${n < 0 ? ltr(s) : s} ج.م`; };

/** Egyptian mobiles are written without the country code, which WhatsApp needs. */
export function whatsapp(phone: string, text = "") {
  const d = phone.replace(/\D/g, "").replace(/^00/, "");
  return `https://wa.me/${/^01\d{9}$/.test(d) ? `2${d}` : d}${text && `?text=${encodeURIComponent(text)}`}`;
}
