"use server";
import { field, lines, link, perform, picture, reelFrom, uuid, type ActionState } from "@/lib/actions";
import { checkKey } from "@/lib/ai/claude";
import { auth } from "@/lib/auth";
import { cairoTime } from "@/lib/dates";
import { run, transaction } from "@/lib/db";
import { BRIEF_FIELDS, type ContentFields } from "@/lib/schemas";
import { encrypt } from "@/lib/secret";
import { requireAdmin, requireArea } from "@/lib/session";
import * as site from "@/lib/site";
import * as team from "@/lib/team";
import type { Project } from "@/lib/types";
import * as flow from "@/lib/workflow";

const project = (form: FormData) => uuid(form, "project");

export async function saveSubscription(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(() => {
    const status = field(form, "status"), starts = field(form, "starts_on");
    if (!["lead", "active", "paused"].includes(status)) throw new flow.RuleError("اختار حالة الاشتراك.");
    if (starts && !/^\d{4}-\d{2}-\d{2}$/.test(starts)) throw new flow.RuleError("تاريخ البداية مش صحيح.");
    const reels = Number(field(form, "reels")), designs = Number(field(form, "designs"));
    return flow.saveSubscription(project(form), {
      status: status as Project["status"], package_name: field(form, "package_name", 100),
      level: Number(field(form, "level")), posts_per_month: reels + designs, reels_per_month: reels, shoots_per_month: Number(field(form, "shoots_per_month")), starts_on: starts || null,
    });
  });
}
export async function saveBrief(_: ActionState, form: FormData) {
  await requireArea("clientEdit");
  return perform(async () => {
    const id = project(form);
    await flow.saveBrief(id, Object.fromEntries(BRIEF_FIELDS.map((f) => [f.key, field(form, f.key)])));
    if (form.get("complete")) return flow.completeBrief(id);
  });
}
export async function reopenBrief(_: ActionState, form: FormData) {
  await requireArea("clientEdit");
  return perform(() => flow.reopenBrief(project(form)), "الأسئلة اتفتحت للعميل.");
}
export async function generatePlan(_: ActionState, form: FormData) {
  await requireArea("plan");
  return perform(() => flow.startStrategy(project(form), field(form, "instructions")), "بدأنا.");
}
export async function savePlan(_: ActionState, form: FormData) {
  await requireArea("plan");
  return perform(async () => {
    const id = project(form), current = await flow.latestStrategy(id);
    if (!current || current.id !== uuid(form)) throw new flow.RuleError("فيه نسخة أحدث من الخطة. حدّث الصفحة.");
    // Only values that already exist in the plan can be replaced, addressed as "pillars.0.name".
    const edit = (value: unknown, path: string): unknown => {
      if (typeof value === "string") return form.has(path) ? field(form, path) : value;
      if (typeof value === "number") return /^\d{1,9}$/.test(field(form, path)) ? Number(field(form, path)) : value;
      if (value === null || typeof value !== "object") return value;
      if (Array.isArray(value)) return value.map((v, i) => edit(v, `${path}.${i}`));
      return Object.fromEntries(Object.entries(value as object).map(([k, v]) => [k, edit(v, path ? `${path}.${k}` : k)]));
    };
    await flow.saveStrategy(current.id, id, edit(current.data, ""));
  });
}
export async function sendPlan(_: ActionState, form: FormData) {
  await requireArea("plan");
  return perform(() => flow.sendStrategy(uuid(form), project(form)), "اتبعتت للعميل.");
}
export async function generateContent(_: ActionState, form: FormData) {
  await requireArea("pieceEdit");
  return perform(() => flow.startContent(project(form), Number(field(form, "month"))), "بدأنا.");
}
/** Reads the design's fields. A slide left empty is dropped. */
function designFrom(form: FormData): ContentFields["design"] {
  const slides = Array.from({ length: 12 }, (_, i) => ({ big: field(form, `slide.${i}.big`, 30), title: field(form, `slide.${i}.title`, 200), lines: lines(form, `slide.${i}.lines`).slice(0, 6) }))
    .filter((s) => s.big || s.title || s.lines.length);
  return slides.length ? { template: (field(form, "template") || undefined) as "classic" | undefined, style: field(form, "style") as "color", photo: field(form, "photo") || null, cta: field(form, "cta", 60), slides } : null;
}
export async function saveItem(_: ActionState, form: FormData) {
  await requireArea("pieceEdit");
  return perform(() => flow.saveItem(uuid(form), project(form), {
    platform: field(form, "platform") as ContentFields["platform"], format: field(form, "format") as ContentFields["format"],
    pillar: field(form, "pillar"), title: field(form, "title"), hook: field(form, "hook"), script: field(form, "script"), caption: field(form, "caption"),
    hashtags: field(form, "hashtags").split(/\s+/).filter(Boolean).map((h) => (h.startsWith("#") ? h : `#${h}`)),
    design_brief: field(form, "design_brief"), needs_shoot: form.has("needs_shoot"), shot_list: lines(form, "shot_list"), design: designFrom(form), reel: reelFrom(form),
  }, field(form, "scheduled_on")));
}
/** The words and look of the design only, for a designer. */
export async function saveDesign(_: ActionState, form: FormData) {
  await requireArea("design");
  return perform(() => flow.saveDesign(uuid(form), project(form), designFrom(form)));
}
export async function rewriteItem(_: ActionState, form: FormData) {
  await requireArea("pieceEdit");
  return perform(() => flow.startRewrite(uuid(form), project(form), field(form, "instructions")), "بدأنا.");
}
export async function removeItem(_: ActionState, form: FormData) {
  await requireArea("pieceEdit");
  return perform(async () => { await flow.deleteItem(uuid(form), project(form)); });
}
export async function sendContent(_: ActionState, form: FormData) {
  await requireArea("pieceEdit");
  return perform(async () => { await flow.sendItems(project(form), form.get("id") ? uuid(form) : undefined); }, "اتبعت للعميل.");
}
export async function saveAsset(_: ActionState, form: FormData) {
  await requireArea("pieces");
  return perform(() => flow.saveAsset(uuid(form), project(form), link(form)));
}
export async function publishItem(_: ActionState, form: FormData) {
  await requireArea("pieceEdit");
  return perform(() => flow.markPublished(uuid(form), project(form)));
}
export async function proposeShoot(_: ActionState, form: FormData) {
  await requireArea("shoots");
  return perform(() => flow.proposeShoot(project(form), cairoTime(field(form, "starts_at")), field(form, "location", 500), field(form, "notes", 2000)), "اتبعت للعميل.");
}
export async function moveShoot(_: ActionState, form: FormData) {
  await requireArea("shoots");
  return perform(() => flow.moveShoot(uuid(form), project(form), cairoTime(field(form, "starts_at"))), "اتبعت للعميل.");
}
export async function finishShoot(_: ActionState, form: FormData) {
  await requireArea("shoots");
  return perform(() => flow.finishShoot(uuid(form), project(form)));
}
export async function verifyChannel(_: ActionState, form: FormData) {
  await requireArea("clientEdit");
  return perform(async () => {
    const access = form.get("ok") ? "verified" : "none";
    await run("update channels set access = $3 where id = $1 and project_id = $2", [uuid(form), project(form), access]);
  });
}
export async function addResource(_: ActionState, form: FormData) {
  await requireArea("library");
  return perform(async () => {
    const kind = field(form, "kind"), title = field(form, "title", 200);
    if (!["design", "editing"].includes(kind) || !title) throw new flow.RuleError("اكتب الاسم واختار النوع.");
    await run("insert into resources (project_id, kind, title, url, notes) values ($1, $2, $3, $4, $5)",
      [form.get("project") ? project(form) : null, kind, title, link(form), field(form, "notes", 1000)]);
  }, "اتضاف.");
}
export async function removeResource(_: ActionState, form: FormData) {
  await requireArea("library");
  return perform(async () => { await run("delete from resources where id = $1", [uuid(form)]); });
}
export async function saveSettings(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(async () => {
    const meta = field(form, "meta_business_id", 40);
    if (meta && !/^\d+$/.test(meta)) throw new flow.RuleError("رقم نشاط Meta لازم يكون أرقام بس.");
    await run("update settings set playbook = $1, meta_business_id = $2, team_review = $3", [field(form, "playbook", 30_000), meta, form.has("team_review")]);
  });
}
async function newPassword() {
  const password = team.temporaryPassword();
  return { password, hash: await (await auth.$context).password.hash(password) };
}
/** Gives a locked-out client a temporary password and signs out their devices. */
export async function resetPassword(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { password, hash } = await newPassword();
  return perform(() => transaction(async (tx) => {
    const owner = "(select u.id from projects p join \"user\" u on u.id = p.owner_id where p.id = $1 and u.role = 'client')";
    const values = [project(form)];
    if (!await run(`update account set password = $2, "updatedAt" = now() where "providerId" = 'credential' and "userId" = ${owner}`, [...values, hash], tx))
      throw new flow.RuleError("مفيش حساب عميل هنا.");
    await run(`delete from session where "userId" = ${owner}`, values, tx);
  }), `كلمة المرور المؤقتة: ${password} (ابعتها للعميل وقوله يغيرها من الإعدادات)`);
}
export async function saveAiKey(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(async () => {
    const key = field(form, "ai_key", 300);
    if (!/^sk-ant-[\w-]+$/.test(key)) throw new flow.RuleError("المفتاح بيبدأ بـ sk-ant-. انسخه كامل.");
    await checkKey(key);
    await run("update settings set ai_key = $1", [encrypt(key)]);
  }, "المفتاح شغال واتحفظ.");
}
export async function removeAiKey() {
  await requireAdmin();
  return perform(async () => { await run("update settings set ai_key = ''"); }, "المفتاح اتمسح.");
}
export async function confirmPayment(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(() => flow.confirmPayment(uuid(form), project(form)));
}
export async function rejectPayment(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(() => flow.rejectPayment(uuid(form), project(form)));
}
export async function closeRequest(_: ActionState, form: FormData) {
  await requireArea("clientEdit");
  return perform(async () => { await run("update team_requests set done = true where id = $1 and project_id = $2", [uuid(form), project(form)]); });
}
function whole(form: FormData, name: string, min: number, max: number, label: string) {
  const v = Number(field(form, name));
  if (!Number.isInteger(v) || v < min || v > max) throw new flow.RuleError(`${label} لازم يكون رقم صحيح من ${min} لـ ${max}.`);
  return v;
}
export async function addPackage(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(async () => {
    const name = field(form, "name", 100), currency = field(form, "currency"), period = field(form, "period");
    if (!name || !["EGP", "SAR", "AED", "USD"].includes(currency) || !["month", "quarter"].includes(period)) throw new flow.RuleError("كمل بيانات الباقة.");
    const reels = whole(form, "reels", 0, 60, "عدد الريلز"), designs = whole(form, "designs", 0, 60, "عدد التصميمات");
    if (reels + designs < 1 || reels + designs > 60) throw new flow.RuleError("مجموع الريلز والتصميمات لازم يكون من 1 لـ 60.");
    await run("insert into packages (name, description, price, currency, period, posts_per_month, shoots_per_month, level, reels_per_month) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
      [name, field(form, "description", 500), whole(form, "price", 1, 10_000_000, "السعر"), currency, period, reels + designs, whole(form, "shoots_per_month", 0, 12, "عدد الجلسات"), whole(form, "level", 1, 3, "المستوى"), reels]);
  }, "الباقة اتضافت.");
}
export async function addShootPack(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(async () => {
    const currency = field(form, "currency");
    if (!["EGP", "SAR", "AED", "USD"].includes(currency)) throw new flow.RuleError("اختار العملة.");
    await run("insert into shoot_packs (reels, price, currency) values ($1, $2, $3)", [whole(form, "reels", 1, 100, "عدد الريلز"), whole(form, "price", 1, 10_000_000, "السعر"), currency]);
  }, "اتضافت.");
}
export async function removeShootPack(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(async () => { await run("update shoot_packs set active = false where id = $1", [uuid(form)]); });
}
export async function answerBooking(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(() => flow.answerBooking(uuid(form), project(form), field(form, "arrived") === "yes"));
}
export async function removePackage(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(async () => { await run("update packages set active = false where id = $1", [uuid(form)]); });
}
export async function savePaymentInfo(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(async () => { await run("update settings set payment_info = $1", [field(form, "payment_info", 2000)]); });
}
export async function addMedia(_: ActionState, form: FormData) {
  await requireArea("brand");
  return perform(async () => flow.addMedia(project(form), field(form, "kind"), await picture(form), field(form, "note", 300)), "اترفعت.");
}
export async function removeMedia(_: ActionState, form: FormData) {
  await requireArea("brand");
  return perform(async () => { await flow.removeMedia(uuid(form), project(form)); });
}
export async function saveColors(_: ActionState, form: FormData) {
  await requireArea("brand");
  return perform(() => flow.saveColors(project(form), [field(form, "main"), field(form, "second")]));
}

// ---------- The company site ----------

export async function setLead(_: ActionState, form: FormData) {
  await requireArea("leads");
  return perform(() => site.setLead(uuid(form), field(form, "status")));
}
export async function removeLead(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(async () => { await site.removeLead(uuid(form)); });
}
export async function addWork(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(async () => site.addWork({ title: field(form, "title", 120), brand: field(form, "brand", 80), service: field(form, "service"), url: field(form, "url") ? link(form) : "", data: await picture(form) }), "ظهرت على الموقع.");
}
export async function removeWork(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(async () => { await site.removeWork(uuid(form)); });
}
export async function saveContact(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(async () => {
    const email = field(form, "email", 200);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new flow.RuleError("الإيميل مش صحيح.");
    const phone = (name: string) => field(form, name) && site.phoneNumber(field(form, name, 40)), url = (name: string) => field(form, name) && link(form, name);
    await site.saveContact({ whatsapp: phone("whatsapp"), phone: phone("phone"), email, address: field(form, "address", 300), facebook: url("facebook"), instagram: url("instagram"), tiktok: url("tiktok") });
  });
}

// ---------- The team, run by the owner only ----------

const jobsFrom = (form: FormData) => form.getAll("jobs").map(String);
export async function addMember(_: ActionState, form: FormData) {
  await requireAdmin();
  const { password, hash } = await newPassword(), email = field(form, "email", 200);
  return perform(() => team.addMember(field(form, "name", 100), email, jobsFrom(form), hash), `اتضاف. الدخول: ${email.toLowerCase()} وكلمة المرور المؤقتة: ${password} (انسخها دلوقتي، مش هتظهر تاني)`);
}
export async function setJobs(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(() => team.setJobs(uuid(form), jobsFrom(form)));
}
export async function resetMemberPassword(_: ActionState, form: FormData) {
  await requireAdmin();
  const { password, hash } = await newPassword();
  return perform(() => team.setMemberPassword(uuid(form), hash), `كلمة المرور المؤقتة: ${password} (انسخها دلوقتي، مش هتظهر تاني)`);
}
export async function removeMember(_: ActionState, form: FormData) {
  await requireAdmin();
  return perform(() => team.removeMember(uuid(form)));
}
