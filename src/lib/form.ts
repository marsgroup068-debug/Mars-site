import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { requireUser } from "./auth";
import { can, isDate, today, type Perm, type User } from "./words";

/** A problem the person can fix. Its message is shown to them as written. */
export class Oops extends Error {}
export type Result = { error?: string; ok?: string; href?: string };

const latin = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/٫/g, ".").replace(/[٬,]/g, "");
/** Reads and checks submitted values. `label` is the field's name as the person sees it. */
export class Fields {
  constructor(private fd: FormData) {}
  text(name: string, label = "", max = 200) {
    const v = this.fd.get(name), s = typeof v === "string" ? v.replace(/\r\n/g, "\n").trim() : "";
    if (label && !s) throw new Oops(`اكتب ${label}.`);
    if (s.length > max) throw new Oops(`${label || "النص"} طويل. أقصى حد ${max} حرف.`);
    return s;
  }
  long(name: string, label = "") { return this.text(name, label, 10000); }
  /** Money or a count. Arabic digits are fine. Empty means 0 unless a label makes it required. */
  num(name: string, label = "") {
    const s = latin(this.text(name));
    if (!s && !label) return 0;
    const n = Number(s);
    if (!s || !Number.isFinite(n) || n < 0 || n > 1e9) throw new Oops(`${label || "الرقم"} لازم يكون رقم صحيح.`);
    return Math.round(n * 100) / 100;
  }
  amount(name: string, label: string) { const n = this.num(name, label); if (!n) throw new Oops(`${label} لازم يكون أكبر من صفر.`); return n; }
  int(name: string, label = "", min = 0, max = 1e9) { const n = this.num(name, label); if (!Number.isInteger(n) || n < min || n > max) throw new Oops(`${label || "الرقم"} لازم يكون من ${min} لـ ${max}.`); return n; }
  id(name: string, label: string) { const n = this.idOr(name); if (!n) throw new Oops(`اختار ${label}.`); return n; }
  idOr(name: string) { const n = Number(this.text(name)); return Number.isInteger(n) && n > 0 && n < 2 ** 31 ? n : null; }
  date(name: string, label: string) { const d = this.dateOr(name); if (!d) throw new Oops(`اختار ${label}.`); return d; }
  dateOr(name: string) { const s = this.text(name); if (!s) return null; if (!isDate(s) || s < "2000" || s > "2100") throw new Oops("التاريخ مش صحيح."); return s; }
  /** The date of something that already happened. */
  past(name: string, label: string) { const d = this.date(name, label); if (d > today()) throw new Oops(`${label} مينفعش يكون في المستقبل.`); return d; }
  month(name: string) { const s = `${this.text(name).slice(0, 7)}-01`; if (!isDate(s)) throw new Oops("اختار الشهر."); return s; }
  timeOr(name: string) { const s = this.text(name); if (!s) return null; if (!/^([01]\d|2[0-3]):[0-5]\d/.test(s)) throw new Oops("الساعة مش صحيحة."); return s; }
  pick<T extends string>(name: string, from: Record<T, unknown>, label = "قيمة صحيحة") { const s = this.text(name); if (!Object.hasOwn(from, s)) throw new Oops(`اختار ${label}.`); return s as T; }
  picks(name: string, from: Record<string, unknown>) { return this.fd.getAll(name).map(String).filter((s) => Object.hasOwn(from, s)); }
  ids(name: string) { return this.fd.getAll(name).map(Number).filter((n) => Number.isInteger(n) && n > 0); }
  /** A column of numbers from repeated rows; an empty cell becomes `empty`. */
  nums(name: string, empty: number) { return this.all(name).map((v) => { const n = Number(latin(v)); if (!Number.isFinite(n) || n < 0 || n > 1e9) throw new Oops("الأرقام لازم تكون صحيحة."); return v ? Math.round(n * 100) / 100 : empty; }); }
  all(name: string) { return this.fd.getAll(name).map((v) => String(v).trim()); }
  on(name: string) { return this.fd.get(name) != null; }
  /** Only web links, so a saved link can never run code. */
  url(name: string) {
    const s = this.text(name, "", 1000);
    if (!s) return "";
    const full = /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`;
    if (!/^https?:\/\/[^\s]+\.[^\s]+$/i.test(full) || !URL.canParse(full)) throw new Oops("الرابط مش صحيح.");
    return full;
  }
}

/** Runs one submitted form: checks who is asking first, then turns any failure into a sentence for them. */
export function action(perm: Perm | "owner" | null, fn: (u: User, f: Fields) => Promise<Result | void>) {
  return async (fd: FormData): Promise<Result> => {
    const u = await requireUser(perm ?? undefined);
    return guard(() => fn(u, new Fields(fd)));
  };
}
export async function guard(fn: () => Promise<Result | void>): Promise<Result> {
  try {
    const out = (await fn()) ?? {};
    revalidatePath("/", "layout");
    return out;
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof Oops) return { error: e.message };
    const code = (e as { code?: string }).code;
    if (code === "23505") return { error: "ده متسجل قبل كده." };
    if (code === "23503") return { error: "فيه بيانات تانية مرتبطة بده، أو إن اللي اخترته اتمسح." };
    console.error(e);
    return { error: "حصلت مشكلة ومتحفظش. جرب تاني." };
  }
}
export const need = (u: User, p: Perm) => { if (!can(u, p)) throw new Oops("مالكش صلاحية تعمل ده."); };
