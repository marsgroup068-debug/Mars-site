import { one, rows, run } from "./db";
import { needName, serviceOf } from "./services";
import type { Package, ShootPack } from "./types";
import { imageType, RuleError } from "./workflow";

export type Contact = { whatsapp?: string; phone?: string; email?: string; address?: string; facebook?: string; instagram?: string; tiktok?: string };
export type Lead = { id: string; name: string; phone: string; business: string; need: string; message: string; status: "new" | "contacted" | "closed"; created_at: Date };
export type Work = { id: string; title: string; brand: string; service: string; url: string };

export const siteUrl = () => (process.env.BETTER_AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const getContact = async () => (await one<{ contact: Contact }>("select contact from settings"))!.contact;
export const saveContact = (c: Contact) => run("update settings set contact = $1", [JSON.stringify(Object.fromEntries(Object.entries(c).filter(([, v]) => v)))]);

const latin = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
/** Keeps the digits, and a leading + if there was one. */
export function phoneNumber(v: string): string {
  const s = latin(v).trim(), digits = s.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15 || /[^\d\s()+.-]/.test(s)) throw new RuleError("رقم الهاتف غير صحيح.");
  return (s.startsWith("+") ? "+" : "") + digits;
}
/** Egyptian mobile numbers are written without the country code, which WhatsApp needs. */
export function whatsappLink(phone: string, text = "") {
  const d = phone.replace(/\D/g, "").replace(/^00/, "");
  return `https://wa.me/${/^01\d{9}$/.test(d) ? `2${d}` : d}${text && `?text=${encodeURIComponent(text)}`}`;
}

// ---------- Enquiries ----------

export async function addLead(x: { name: string; phone: string; business: string; need: string; message: string }) {
  if (!x.name) throw new RuleError("يرجى كتابة الاسم.");
  const phone = phoneNumber(x.phone);
  const recent = (await one<{ mine: number; all: number }>("select count(*) filter (where phone = $1)::int as mine, count(*)::int as all from leads where created_at > now() - interval '1 hour'", [phone]))!;
  if (recent.mine >= 3) throw new RuleError("سبق أن استلمنا طلبك، وسنتواصل معك.");
  if (recent.all >= 100) throw new RuleError("عدد الطلبات كبير حاليًا. يرجى المحاولة بعد قليل.");
  await run("insert into leads (name, phone, business, need, message) values ($1, $2, $3, $4, $5)", [x.name, phone, x.business, needName(x.need) ? x.need : "", x.message]);
}
export const getLeads = () => rows<Lead>("select * from leads order by status = 'closed', created_at desc limit 300");
export const newLeads = async () => (await one<{ n: number }>("select count(*)::int as n from leads where status = 'new'"))!.n;
export async function setLead(id: string, status: string) {
  if (!["new", "contacted", "closed"].includes(status)) throw new RuleError("اختار حالة الطلب.");
  await run("update leads set status = $2 where id = $1", [id, status]);
}
export const removeLead = (id: string) => run("delete from leads where id = $1", [id]);

// ---------- Work samples ----------

export const getWorks = (service?: string) => rows<Work>("select id, title, brand, service, url from works where $1::text is null or service = $1 order by created_at desc", [service ?? null]);
export async function addWork(x: { title: string; brand: string; service: string; url: string; data: Buffer }) {
  if (!x.title) throw new RuleError("اكتب عنوان للشغل.");
  if (!serviceOf(x.service)) throw new RuleError("اختار الخدمة.");
  const mime = imageType(x.data);
  if (!mime) throw new RuleError("الملف ده مش صورة. ارفع PNG أو JPG.");
  if (x.data.length > 1_000_000) throw new RuleError("الصورة كبيرة. جرب واحدة أصغر.");
  if ((await one<{ n: number }>("select count(*)::int as n from works"))!.n >= 100) throw new RuleError("وصلت لأقصى عدد، وهو 100. امسح حاجة قديمة الأول.");
  await run("insert into works (title, brand, service, url, mime, data) values ($1, $2, $3, $4, $5, $6)", [x.title, x.brand, x.service, x.url, mime, x.data]);
}
export const removeWork = (id: string) => run("delete from works where id = $1", [id]);

export const getPrices = async () => {
  const [packages, packs] = await Promise.all([rows<Package>("select * from packages where active order by price"), rows<ShootPack>("select * from shoot_packs where active order by currency, reels")]);
  return { packages, packs };
};
