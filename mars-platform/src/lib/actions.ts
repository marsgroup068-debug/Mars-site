import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { AIError } from "./ai";
import { RuleError, runJob } from "./workflow";

export type ActionState = { error?: string; ok?: string };
export type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

/** Runs a step, starts any AI job it returns, and turns broken rules into a message on the form. */
export async function perform(work: () => Promise<string | void | undefined>, ok = "اتحفظ."): Promise<ActionState> {
  try {
    const job = await work();
    if (job) after(() => runJob(job));
    revalidatePath("/", "layout");
    return { ok };
  } catch (e) {
    if (e instanceof RuleError || e instanceof AIError) return { error: e.message };
    throw e;
  }
}
export const field = (form: FormData, name: string, max = 10_000) => String(form.get(name) ?? "").trim().slice(0, max);
export const lines = (form: FormData, name: string) => field(form, name).split("\n").map((l) => l.trim()).filter(Boolean);
export function uuid(form: FormData, name = "id"): string {
  const v = field(form, name);
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v)) throw new RuleError("الطلب مش صحيح. حدّث الصفحة.");
  return v;
}
/** An uploaded picture as bytes. Its type is checked where it is stored. */
export async function picture(form: FormData): Promise<Buffer> {
  const f = form.get("file");
  if (!(f instanceof Blob) || !f.size) throw new RuleError("اختار صورة.");
  return Buffer.from(await f.arrayBuffer());
}
/** Only http(s) links are stored, so a saved link can never run script when opened. */
export function link(form: FormData, name = "url"): string {
  let v = field(form, name, 2000);
  if (v && !/^[a-z][a-z0-9+.-]*:/i.test(v)) v = `https://${v}`;
  try {
    const u = new URL(v);
    if ((u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".")) return u.href;
  } catch { /* falls through */ }
  throw new RuleError("اللينك مش صحيح.");
}
