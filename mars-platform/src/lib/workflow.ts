import { pickTemplate, type TemplateKey } from "./templates";
import { ai, AIError, isDemo, type Result, type Usage } from "./ai";
import { analysisPrompt, contentPrompt, directionPrompt, executionPrompt, interviewSystem, researchPrompt, rewritePrompt, supportSystem, trendsPrompt, type PlanInput } from "./ai/prompts";
import { one, rows, run, transaction } from "./db";
import { addDays, showDateTime, today } from "./dates";
import { levelOf, slots } from "./levels";
import { essentials, firstDay, fixMix, settle } from "./plan";
import { Analysis, BRIEF_FIELDS, ContentFields, Design, Direction, Execution, isFilm, isPlan, Plan, Reel, ShortPlan, type Brief, type ContentDraft, type Strategy } from "./schemas";
import type { Booking, Item, Job, Media, Message, Package, Payment, Project, Resource, ScriptVersion, Settings, Shoot, ShootPack, StrategyRow } from "./types";

/** A rule the person ran into. The message is shown to them. */
export class RuleError extends Error {}

const MAX_CLIENT_MESSAGES = 100;
const MAX_LEAD_MESSAGES_PER_DAY = 600; // across everyone who hasn't subscribed yet
const MAX_SUPPORT_MESSAGES_PER_DAY = 40;
// After this many automatic rewrites of the same thing, a person takes over.
const MAX_AUTO_CHANGES = 3;
// A running job reports every 20 seconds. Silence this long means its server stopped.
const JOB_TIMEOUT = "3 minutes";

// ---------- Reading ----------

export async function getProject(id: string): Promise<Project | undefined> {
  return /^[0-9a-f-]{36}$/.test(id) ? one<Project>("select * from projects where id = $1", [id]) : undefined;
}
async function mustProject(id: string): Promise<Project> {
  const p = await getProject(id);
  if (!p) throw new RuleError("المشروع مش موجود.");
  return p;
}
export async function projectFor(userId: string): Promise<Project> {
  await run("insert into projects (owner_id) values ($1) on conflict (owner_id) do nothing", [userId]);
  return (await one<Project>("select * from projects where owner_id = $1", [userId]))!;
}
export const getSettings = async () => (await one<Settings>("select playbook, meta_business_id, team_review, payment_info from settings"))!;
export const getMessages = (projectId: string, thread: "interview" | "support" = "interview") =>
  rows<Message>("select id, role, content from messages where project_id = $1 and thread = $2 order by id", [projectId, thread]);
/** Whether AI work goes straight to the client. */
const onAutopilot = async () => !(await getSettings()).team_review;
export const latestStrategy = (projectId: string) =>
  one<StrategyRow>("select * from strategies where project_id = $1 order by version desc limit 1", [projectId]);
export const getItems = (projectId: string) =>
  rows<Item>("select * from content_items where project_id = $1 order by scheduled_on, created_at, id", [projectId]);
export const missingFields = (brief: Brief) => BRIEF_FIELDS.filter((f) => f.required && !brief[f.key]?.trim());

/** Latest job for each piece of work, with a job that died half way shown as failed. */
export const latestJobs = (projectId: string) => rows<Job>(
  `select distinct on (lock_key) id, project_id, kind, lock_key, params, step,
     case when status = 'running' and beat_at < now() - interval '${JOB_TIMEOUT}' then 'failed' else status end as status,
     case when status = 'running' then 'الشغل وقف قبل ما يخلص. جرب تاني.' else error end as error
   from jobs where project_id = $1 and kind not in ('interview', 'support') order by lock_key, created_at desc`, [projectId]);

async function resourceText(projectId: string): Promise<string> {
  const list = await rows<Resource>("select * from resources where project_id is null or project_id = $1 order by created_at", [projectId]);
  return list.map((r) => `- ${r.kind === "design" ? "قالب تصميم" : "مورد مونتاج"}: ${r.title}${r.notes ? ` (${r.notes})` : ""}`).join("\n");
}

// ---------- Jobs ----------

async function startJob(projectId: string, kind: Job["kind"], lockKey: string = kind, params: Job["params"] = {}): Promise<string> {
  await run(`update jobs set status = 'failed', error = 'الشغل وقف قبل ما يخلص. جرب تاني.', finished_at = now()
    where project_id = $1 and lock_key = $2 and status = 'running' and beat_at < now() - interval '${JOB_TIMEOUT}'`, [projectId, lockKey]);
  const job = await one<{ id: string }>(
    `insert into jobs (project_id, kind, lock_key, params) values ($1, $2, $3, $4)
     on conflict (project_id, lock_key) where status = 'running' do nothing returning id`, [projectId, kind, lockKey, params]);
  if (!job) throw new RuleError("الشغل ده شغال دلوقتي. استنى لما يخلص.");
  return job.id;
}
const finishJob = (id: string, error = "") =>
  run("update jobs set status = $2, error = $3, finished_at = now() where id = $1", [id, error ? "failed" : "done", error]);

async function recordUsage(projectId: string, kind: string, usage?: Usage) {
  if (usage) await run("insert into ai_usage (project_id, kind, model, input_tokens, output_tokens) values ($1, $2, $3, $4, $5)",
    [projectId, kind, usage.model, usage.input, usage.output]);
}

/** Does the work of a started job. Never throws: the outcome is stored on the job. */
export async function runJob(id: string): Promise<void> {
  const job = await one<Job>("select * from jobs where id = $1 and status = 'running'", [id]);
  if (!job) return;
  // Hosts that sleep when nobody visits would cut long writing short; our own visits keep this one up.
  const site = process.env.BETTER_AUTH_URL;
  const awake = setInterval(() => {
    void run("update jobs set beat_at = now() where id = $1", [id]).catch(() => {});
    if (site?.startsWith("https://")) void fetch(`${site}/login`).catch(() => {});
  }, 20_000);
  try {
    if (job.kind === "strategy") await writeStrategy(job);
    else if (job.kind === "content") await writeContent(job);
    else if (job.kind === "rewrite") await rewriteItem(job);
    await finishJob(id);
  } catch (e) {
    const known = e instanceof AIError || e instanceof RuleError;
    if (!known) console.error("job failed", id, e);
    await finishJob(id, known ? e.message : "حصل خطأ غير متوقع. جرب تاني.");
  } finally {
    clearInterval(awake);
  }
}

// ---------- Interview and brief ----------

export async function sendMessage(projectId: string, content: string): Promise<{ reply: string; brief: Brief }> {
  content = content.trim();
  if (!content) throw new RuleError("اكتب رسالتك الأول.");
  if (content.length > 4000) throw new RuleError("الرسالة طويلة. قسمها على رسالتين.");
  const job = await startJob(projectId, "interview");
  try {
    // Read under the lock, so a message sent right after another one sees its answer.
    const p = await mustProject(projectId);
    if (p.brief_completed_at) throw new RuleError("الملف اتعتمد خلاص. لو فيه تعديل كلم فريق مارس.");
    const history = await getMessages(projectId);
    if (history.filter((m) => m.role === "user").length >= MAX_CLIENT_MESSAGES)
      throw new RuleError("وصلت لآخر الجلسة. كمل الناقص في الملف بإيدك واعتمده.");
    if (p.status === "lead") {
      const used = (await one<{ n: number }>(`select count(*)::int as n from messages m join projects p on p.id = m.project_id
        where m.role = 'user' and p.status = 'lead' and m.created_at > now() - interval '1 day'`))!.n;
      if (used >= MAX_LEAD_MESSAGES_PER_DAY) throw new RuleError("فيه ضغط كبير النهارده. جرب بكرة أو كلم فريق مارس.");
    }
    const { playbook } = await getSettings();
    // A conversation has to open with the client; the greeting on screen is not stored.
    const { value, usage } = await (await ai()).interview(interviewSystem(playbook, p.brief), [...history, { role: "user", content }], p.brief);
    const update = Object.fromEntries(value.brief.filter((x) => x.value.trim()).map((x) => [x.key, x.value.trim().slice(0, 3000)]));
    const brief = await transaction(async (tx) => {
      await run("insert into messages (project_id, role, content) values ($1, 'user', $2), ($1, 'assistant', $3)", [projectId, content, value.reply], tx);
      return (await one<{ brief: Brief }>("update projects set brief = brief || $2, suggested_level = coalesce($3, suggested_level) where id = $1 returning brief", [projectId, update, value.level && Number(value.level)], tx))!.brief;
    });
    await recordUsage(projectId, "interview", usage);
    await finishJob(job);
    return { reply: value.reply, brief };
  } catch (e) {
    await finishJob(job, "failed");
    throw e;
  }
}

export async function saveBrief(projectId: string, brief: Brief) {
  const clean = Object.fromEntries(BRIEF_FIELDS.map((f) => [f.key, (brief[f.key] ?? "").trim().slice(0, 3000)]));
  await run("update projects set brief = $2 where id = $1", [projectId, clean]);
}

/** Closes the interview. Returns a job to run when the client is already subscribed. */
export async function completeBrief(projectId: string): Promise<string | undefined> {
  const p = await mustProject(projectId);
  if (p.brief_completed_at) return;
  const missing = missingFields(p.brief);
  if (missing.length) throw new RuleError(`لسه ناقص: ${missing.map((f) => f.label).join("، ")}.`);
  const closed = await run("update projects set brief_completed_at = now() where id = $1 and brief_completed_at is null", [projectId]);
  if (closed && p.status === "active" && (await latestStrategy(projectId))?.status !== "approved") return startStrategy(projectId, "", true);
}

/** Lets a client go back to the questions, for example when new ones were added. Approving the file again writes a new plan. */
export async function reopenBrief(projectId: string) {
  if ((await latestStrategy(projectId))?.status === "approved") throw new RuleError("الخطة معتمدة خلاص، فالملف مقفول.");
  if ((await latestJobs(projectId)).some((j) => j.kind === "strategy" && j.status === "running")) throw new RuleError("الخطة بتتكتب دلوقتي. استنى لما تخلص.");
  if (!await run("update projects set brief_completed_at = null where id = $1 and brief_completed_at is not null", [projectId])) throw new RuleError("الملف مفتوح للعميل خلاص.");
}

/** The account manager's chat, open once the brief is approved. May return a job for a change the client asked for. */
export async function sendSupport(projectId: string, content: string): Promise<{ reply: string; job?: string }> {
  content = content.trim();
  if (!content) throw new RuleError("اكتب رسالتك الأول.");
  if (content.length > 4000) throw new RuleError("الرسالة طويلة. قسمها على رسالتين.");
  const lock = await startJob(projectId, "support");
  try {
    const p = await mustProject(projectId);
    if (!p.brief_completed_at) throw new RuleError("كمل ملف نشاطك الأول.");
    const used = (await one<{ n: number }>("select count(*)::int as n from messages where project_id = $1 and thread = 'support' and role = 'user' and created_at > now() - interval '1 day'", [projectId]))!.n;
    if (used >= MAX_SUPPORT_MESSAGES_PER_DAY) throw new RuleError("وصلت لحد رسايل النهارده. كمل بكرة، أو كلم فريق مارس.");
    const [{ playbook }, strategy, items, shoots, channels, payment, history] = await Promise.all([getSettings(), latestStrategy(projectId), getItems(projectId),
      rows<Shoot>("select * from shoots where project_id = $1 order by starts_at", [projectId]),
      rows("select platform, access from channels where project_id = $1", [projectId]), pendingPayment(projectId), getMessages(projectId, "support")]);
    const seen = items.filter((i) => i.status !== "draft");
    const context = {
      today: today(), brief: p.brief, subscription: payment ? "الدفع بيتراجع" : p.status, package: p.package_name,
      plan: strategy && strategy.status !== "draft" ? { status: strategy.status, ...essentials(strategy.data) } : "لسه بتتجهز",
      content: seen.map((i, n) => ({ number: n + 1, status: i.status, date: i.scheduled_on, platform: i.platform, format: i.format, title: i.title, caption: i.caption })),
      shoots: shoots.map((s) => ({ status: s.status, when: showDateTime(s.starts_at), location: s.location })), accounts: channels,
    };
    // Keep the recent part of a long chat; it has to open with the client.
    const { value, usage } = await (await ai()).support(supportSystem(playbook, context), [...history.slice(-30), { role: "user", content }]);
    await recordUsage(projectId, "support", usage);
    let { reply } = value, job: string | undefined;
    const note = value.note?.trim() || content;
    try {
      if (value.action === "change_plan" && strategy) job = await answerStrategy(strategy.id, projectId, false, note);
      if (value.action === "change_item") job = await answerItems(projectId, seen[(value.item_number ?? 0) - 1]?.id, false, note);
      if (value.action === "team") await run("insert into team_requests (project_id, note) values ($1, $2)", [projectId, note]);
    } catch (e) {
      if (!(e instanceof RuleError)) throw e;
      reply += `\n\nبس الطلب ما اتنفذش: ${e.message}`;
    }
    await run("insert into messages (project_id, thread, role, content) values ($1, 'support', 'user', $2), ($1, 'support', 'assistant', $3)", [projectId, content, reply]);
    await finishJob(lock);
    return { reply, job };
  } catch (e) {
    await finishJob(lock, "failed");
    throw e;
  }
}

// ---------- Payment ----------

export const pendingPayment = (projectId: string) => one<Payment>("select * from payments where project_id = $1 and status = 'pending'", [projectId]);

/** The client says they paid. Nothing starts until the money is confirmed. */
export async function submitPayment(projectId: string, packageId: string, phone: string, reference: string) {
  const p = await mustProject(projectId);
  if (!p.brief_completed_at) throw new RuleError("كمل ملف نشاطك الأول.");
  if (p.status === "active") throw new RuleError("اشتراكك مفعل خلاص.");
  if (!/^\+?[\d\s-]{8,20}$/.test(phone)) throw new RuleError("رقم الموبايل مش صحيح.");
  if (!reference) throw new RuleError("اكتب رقم العملية أو الرقم اللي حولت منه.");
  const offer = await one<Package>("select * from packages where id = $1 and active", [packageId]);
  if (!offer) throw new RuleError("الباقة دي مبقتش متاحة. اختار تاني.");
  if (!await run(`insert into payments (project_id, package_name, amount, currency, period, posts_per_month, shoots_per_month, phone, reference, level, reels_per_month)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict (project_id) where status = 'pending' do nothing`,
    [projectId, offer.name, offer.price, offer.currency, offer.period, offer.posts_per_month, offer.shoots_per_month, phone, reference, offer.level, offer.reels_per_month])) throw new RuleError("وصلنا طلبك قبل كده وبيتراجع.");
}
/** Money is in: the subscription opens and the plan starts right away. A payment gateway would call this too. */
export async function confirmPayment(id: string, projectId: string): Promise<string | undefined> {
  const pay = await one<Payment>("update payments set status = 'confirmed' where id = $1 and project_id = $2 and status = 'pending' returning *", [id, projectId]);
  if (!pay) throw new RuleError("الدفعة دي اتراجعت قبل كده.");
  const p = await mustProject(projectId);
  return saveSubscription(projectId, { status: "active", package_name: pay.package_name, level: pay.level, posts_per_month: pay.posts_per_month, reels_per_month: pay.reels_per_month, shoots_per_month: pay.shoots_per_month, starts_on: p.starts_on });
}
export async function rejectPayment(id: string, projectId: string) {
  if (!await run("update payments set status = 'rejected' where id = $1 and project_id = $2 and status = 'pending'", [id, projectId])) throw new RuleError("الدفعة دي اتراجعت قبل كده.");
}

// ---------- Subscription ----------

export type Subscription = { status: Project["status"]; package_name: string; level: number; posts_per_month: number; reels_per_month: number; shoots_per_month: number; starts_on: string | null };

/** Saves the subscription. The first activation of a client with a finished brief starts the plan. */
export async function saveSubscription(projectId: string, s: Subscription): Promise<string | undefined> {
  const p = await mustProject(projectId);
  if (!Number.isInteger(s.posts_per_month) || s.posts_per_month < 1 || s.posts_per_month > 60) throw new RuleError("عدد القطع لازم يكون من 1 لـ 60.");
  if (!Number.isInteger(s.reels_per_month) || s.reels_per_month < 0 || s.reels_per_month > s.posts_per_month) throw new RuleError("عدد الريلز مش مظبوط.");
  if (!levelOf(s.level)) throw new RuleError("اختار المستوى.");
  if (!Number.isInteger(s.shoots_per_month) || s.shoots_per_month < 0 || s.shoots_per_month > 12) throw new RuleError("عدد جلسات التصوير لازم يكون من 0 لـ 12.");
  await run("update projects set status = $2, package_name = $3, posts_per_month = $4, shoots_per_month = $5, starts_on = $6, level = $7, reels_per_month = $8 where id = $1",
    [projectId, s.status, s.package_name, s.posts_per_month, s.shoots_per_month, s.starts_on, s.level, s.reels_per_month]);
  if (s.status === "active" && p.brief_completed_at && !(await latestStrategy(projectId))
    && !(await latestJobs(projectId)).some((j) => j.kind === "strategy")) return startStrategy(projectId, "", true);
}
function mustBeActive(p: Project) {
  if (p.status !== "active") throw new RuleError("الاشتراك مش مفعل.");
}

// ---------- Strategy ----------

export async function startStrategy(projectId: string, instructions = "", bySystem = false): Promise<string> {
  const p = await mustProject(projectId);
  mustBeActive(p);
  if (!p.brief_completed_at) throw new RuleError("ملف العميل لسه ما اتعتمدش.");
  if ((await latestStrategy(projectId))?.status === "approved") throw new RuleError("الخطة معتمدة خلاص.");
  return startJob(projectId, "strategy", "strategy", { instructions, auto: bySystem && await onAutopilot() });
}
/** What the client paid for the 90 days, as far as the site knows. */
async function paidFor(projectId: string): Promise<{ currency: string; fee: number | null }> {
  const pay = await one<Payment>("select * from payments where project_id = $1 and status = 'confirmed' order by created_at desc limit 1", [projectId]);
  return { currency: pay?.currency ?? "EGP", fee: pay ? pay.amount * (pay.period === "month" ? 3 : 1) : null };
}
async function writeStrategy(job: Job) {
  const p = await mustProject(job.project_id);
  const before = (await latestStrategy(p.id))?.data;
  const [{ playbook }, writer, demo, paid, resources] = await Promise.all([getSettings(), ai(), isDemo(), paidFor(p.id), resourceText(p.id)]);
  const step = async <T>(name: string, work: Promise<Result<T>>): Promise<T> => {
    await run("update jobs set step = $2 where id = $1", [job.id, name]);
    const { value, usage } = await work;
    await recordUsage(p.id, "strategy", usage);
    return value;
  };
  // A revision starts from the version the client saw, unless that one was only sample text.
  const previous = job.params.instructions && before && isPlan(before) && (demo || !before.demo) ? before : undefined;
  const input: PlanInput = { project: p, playbook, resources, start: firstDay(p.starts_on), ...paid, research: "", previous, instructions: job.params.instructions };
  if (!previous) input.research = await step("بنبحث عن السوق والمنافسين", writer.research(researchPrompt(p)));
  const analysis = await step("بنكتب: إحنا فين؟", writer.analysis(analysisPrompt(input, Analysis.shape), p, input.start));
  const direction = await step("بنكتب: رايحين فين؟", writer.direction(directionPrompt(input, analysis, Direction.shape), p));
  const execution = await step("بنكتب: هنوصل إزاي؟", writer.execution(executionPrompt(input, analysis, direction, Execution.shape), p));
  // Only links that really came from the search are shown as sources.
  const known = previous ? previous.sources.map((x) => x.url).join(" ") : input.research;
  const mix = fixMix(execution.content.mix, p.posts_per_month, p.reels_per_month);
  const value = settle({ ...analysis, ...direction, ...execution, content: { ...execution.content, mix }, level: p.level, sources: analysis.sources.filter((x) => /^https?:\/\//.test(x.url) && known.includes(x.url)), start: input.start, ...paid, demo });
  // The client may have approved the version on their screen while this one was being written.
  const added = await run(`insert into strategies (project_id, version, data, status)
    select $1::uuid, coalesce(max(version), 0) + 1, $2::jsonb, $3 from strategies where project_id = $1::uuid having not coalesce(bool_or(status = 'approved'), false)`,
    [p.id, value, job.params.auto ? "client_review" : "draft"]);
  if (!added) throw new RuleError("العميل اعتمد الخطة الحالية، فالنسخة الجديدة ما اتحفظتش.");
}
export async function saveStrategy(id: string, projectId: string, data: unknown) {
  const parsed = (isPlan(data as Strategy) ? Plan : ShortPlan).safeParse(data);
  if (!parsed.success) throw new RuleError("فيه خانة مش مظبوطة في الخطة.");
  const value = isPlan(parsed.data) ? settle(parsed.data) : parsed.data;
  if (!await run("update strategies set data = $3 where id = $1 and project_id = $2 and status in ('draft', 'changes_requested')", [id, projectId, value]))
    throw new RuleError("الخطة عند العميل أو معتمدة، فمش هتتعدل دلوقتي.");
}
const newest = "version = (select max(version) from strategies where project_id = $2)";
export async function sendStrategy(id: string, projectId: string) {
  if (!await run(`update strategies set status = 'client_review' where id = $1 and project_id = $2 and status in ('draft', 'changes_requested') and ${newest}`, [id, projectId]))
    throw new RuleError("الخطة دي اتبعتت قبل كده.");
}
/** Client's answer on the plan. Approval starts the first month's content. */
export async function answerStrategy(id: string, projectId: string, approve: boolean, note: string): Promise<string | undefined> {
  if (!approve && !note.trim()) throw new RuleError("اكتب التعديل اللي محتاجه.");
  if (!(await mustProject(projectId)).brief_completed_at) throw new RuleError("ملف نشاطك مفتوح للتعديل. اعتمده الأول، والخطة هتتكتب عليه من جديد.");
  if (!await run(`update strategies set status = $3, client_note = $4 where id = $1 and project_id = $2 and status = 'client_review' and ${newest}`,
    [id, projectId, approve ? "approved" : "changes_requested", approve ? "" : note.trim()])) throw new RuleError("الخطة دي اتغيرت. حدّث الصفحة.");
  if ((await mustProject(projectId)).status !== "active") return;
  if (approve) return startContent(projectId, 1, true);
  if (await onAutopilot() && (await latestStrategy(projectId))!.version <= MAX_AUTO_CHANGES) return startStrategy(projectId, note.trim(), true);
}

// ---------- Content ----------

export async function startContent(projectId: string, month: number, bySystem = false): Promise<string> {
  if (![1, 2, 3].includes(month)) throw new RuleError("الشهر مش صحيح.");
  mustBeActive(await mustProject(projectId));
  if ((await latestStrategy(projectId))?.status !== "approved") throw new RuleError("لازم العميل يعتمد الخطة الأول.");
  if (await one("select 1 from content_items where project_id = $1 and month = $2", [projectId, month])) throw new RuleError("محتوى الشهر ده موجود خلاص.");
  return startJob(projectId, "content", "content", { month, auto: bySystem && await onAutopilot() });
}
/** What works in reels for this field now, looked up at most every two weeks. */
async function trendsFor(p: Project, writer: Awaited<ReturnType<typeof ai>>): Promise<string> {
  if (p.trends_at && p.trends_at.getTime() > Date.now() - 14 * 86_400_000) return p.trends;
  const { value, usage } = await writer.research(trendsPrompt(p));
  await recordUsage(p.id, "trends", usage);
  await run("update projects set trends = $2, trends_at = now() where id = $1", [p.id, value || p.trends]);
  return value || p.trends;
}
const BATCH = 8;
/** The writer sees short codes instead of ids, so it can't misspell one. */
const photosFor = async (projectId: string) => (await getMedia(projectId)).filter((m) => m.kind === "photo").map((m, i) => ({ code: `p${i + 1}`, id: m.id, note: m.note }));
type Photos = Awaited<ReturnType<typeof photosFor>>;
const withIds = (d: ContentDraft["design"], photos: Photos) => ({ ...d, photo: photos.find((x) => x.code === d.photo)?.id ?? null });
async function writeContent(job: Job) {
  const p = await mustProject(job.project_id);
  const month = job.params.month!;
  if (await one("select 1 from content_items where project_id = $1 and month = $2", [p.id, month])) return;
  const strategy = (await latestStrategy(p.id))!.data;
  const { playbook } = await getSettings();
  const earlier = (await getItems(p.id)).map((i) => i.title), photos = await photosFor(p.id), resources = await resourceText(p.id), writer = await ai();
  const trends = p.reels_per_month ? await trendsFor(p, writer) : "";
  // The plan decides how many sessions the month needs, within what the package covers.
  const planned = strategy.shoots.filter((s) => s.month === month).reduce((n, s) => n + s.sessions, 0);
  const sessions = Math.min(p.shoots_per_month, strategy.shoots.length ? planned : p.shoots_per_month);
  // A full month is too long for one reply, so it is written a few pieces at a time.
  const looks: TemplateKey[] = [];
  const wanted = slots(p.posts_per_month, p.reels_per_month), written: (ContentDraft & { day: number })[] = [];
  while (written.length < wanted.length) {
    const from = written.length, batch = wanted.slice(from, from + BATCH);
    await run("update jobs set step = $2 where id = $1", [job.id, `كتبنا ${from} من ${wanted.length}`]);
    const input = { project: p, strategy, sessions, slots: batch, from, photos: photos.map((x) => x.code) };
    const { value, usage } = await writer.content(contentPrompt(input, { playbook, resources, month, photos, trends, earlier: [...earlier, ...written.map((i) => i.reel ? `${i.title} (${i.reel.stage})` : i.title)] }), input);
    await recordUsage(p.id, "content", usage);
    if (!value.items.length) throw new AIError("المحتوى رجع فاضي. جرب تاني.");
    value.items.slice(0, batch.length).forEach((item, k) => {
      const { day, reel } = batch[k]!;
      // The package fixes what each place in the month is, whatever the writer called it.
      const format = reel ? "ريل" : item.format === "كاروسيل" ? "كاروسيل" : "تصميم", needs_shoot = reel && sessions > 0 && item.needs_shoot;
      const template = pickTemplate(item.design.template, item.design, looks); looks.push(template);
      written.push({ ...item, day, format, needs_shoot, shot_list: reel ? item.shot_list : [], design: { ...withIds(item.design, photos), template }, reel: reel ? item.reel : null });
    });
  }
  // The plan's own dates hold unless the client took too long to approve it.
  const firstPost = isPlan(strategy) && strategy.start >= addDays(today(), 3) ? strategy.start : addDays(today(), 7);
  await transaction(async (tx) => {
    const start = (await one<{ starts_on: string }>("update projects set starts_on = coalesce(starts_on, $2) where id = $1 returning starts_on",
      [p.id, firstPost], tx))!.starts_on;
    for (const { day, ...i } of written) {
      const offset = (month - 1) * 30 + day - 1;
      await run(`insert into content_items (project_id, month, scheduled_on, platform, format, pillar, title, hook, script, caption, hashtags, design_brief, needs_shoot, shot_list, status, design, reel)
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
        [p.id, month, addDays(start, offset), i.platform, i.format, i.pillar, i.title, i.hook, i.script, i.caption, i.hashtags, i.design_brief, i.needs_shoot, i.shot_list, job.params.auto ? "client_review" : "draft", i.design, i.reel], tx);
    }
  });
}

/** Keeps the script a change is about to replace, so it can be brought back. */
async function keepScript(id: string, next: { hook: string; reel: Reel | null; script: string }) {
  await run(`insert into script_versions (item_id, hook, reel, script) select id, hook, reel, script from content_items
    where id = $1 and format in ('ريل', 'ستوري') and (hook, script, reel) is distinct from ($2::text, $3::text, $4::jsonb)`, [id, next.hook, next.script, next.reel]);
  await run("delete from script_versions where item_id = $1 and id not in (select id from script_versions where item_id = $1 order by created_at desc limit 10)", [id]);
}
export const getVersions = (id: string, projectId: string) =>
  rows<ScriptVersion>("select v.* from script_versions v join content_items c on c.id = v.item_id where c.id = $1 and c.project_id = $2 order by v.created_at desc", [id, projectId]);
/** A client can change a script until it is filmed. After that the words are already on tape. */
const UNFILMED = `format = 'ريل' and status in ('client_review', 'approved') and asset_url = ''
  and not exists (select 1 from shoots s where s.id = shoot_id and s.status = 'done')`;
export const canEditScript = async (id: string, projectId: string) => !!await one(`select 1 from content_items where id = $1 and project_id = $2 and ${UNFILMED}`, [id, projectId]);
const filmed = () => new RuleError("السكريبت ده اتصور أو بيتعدل دلوقتي، فمش هيتغير.");
async function putScript(id: string, projectId: string, hook: string, reel: Reel | null, script = "") {
  if (!await one(`select 1 from content_items where id = $1 and project_id = $2 and ${UNFILMED}`, [id, projectId])) throw filmed();
  await keepScript(id, { hook, reel, script });
  if (!await run(`update content_items set hook = $3, reel = $4, script = $5 where id = $1 and project_id = $2 and ${UNFILMED}`, [id, projectId, hook, reel, script])) throw filmed();
}
export async function saveScript(id: string, projectId: string, hook: string, reel: unknown) {
  const r = Reel.safeParse(reel);
  if (!r.success || !hook.trim() || !r.data.scenes.length || !r.data.cta) throw new RuleError("السكريبت محتاج هوك ومشهد واحد على الأقل وCTA.");
  await putScript(id, projectId, hook.trim(), r.data);
}
/** Swaps the opening line with one of its alternatives. */
export async function pickHook(id: string, projectId: string, index: number) {
  const item = await one<Item>("select * from content_items where id = $1 and project_id = $2", [id, projectId]), next = item?.reel?.hooks[index];
  if (!next) throw new RuleError("الهوك ده اتغير. حدّث الصفحة.");
  await putScript(id, projectId, next, { ...item!.reel!, hooks: item!.reel!.hooks.map((h, i) => i === index ? item!.hook : h) });
}
export async function restoreScript(id: string, projectId: string, version: string) {
  const v = (await getVersions(id, projectId)).find((x) => x.id === version);
  if (!v) throw new RuleError("النسخة دي مش موجودة.");
  await putScript(id, projectId, v.hook, v.reel, v.script);
}
/** The client asks for a stronger script, even after approving it. It comes back for their review. */
export async function renewScript(id: string, projectId: string, note: string): Promise<string | undefined> {
  mustBeActive(await mustProject(projectId));
  const wish = note.trim() || "اكتب نسخة أقوى من السكريبت: هوك من نوع مختلف، ومشاهد أسرع، وCTA أوضح. نفس الموضوع ونفس الدايرة.";
  if (!await run(`update content_items set status = 'changes_requested', client_note = $3 where id = $1 and project_id = $2 and ${UNFILMED}`, [id, projectId, wish])) throw filmed();
  return autoRewrite(projectId, id, wish);
}
/** Starts the rewrite, unless a person reviews first or this piece has been rewritten enough times. */
async function autoRewrite(projectId: string, id: string, note: string): Promise<string | undefined> {
  if ((await mustProject(projectId)).status !== "active" || !await onAutopilot()) return;
  const before = (await one<{ n: number }>("select count(*)::int as n from jobs where project_id = $1 and lock_key = $2 and status = 'done'", [projectId, `rewrite:${id}`]))!.n;
  if (before < MAX_AUTO_CHANGES) return startRewrite(id, projectId, note, true);
}

const EDITABLE = "status in ('draft', 'changes_requested')";
async function updateItem(id: string, projectId: string, fields: ContentFields, extra = "") {
  const f = ContentFields.parse(fields);
  if (await one(`select 1 from content_items where id = $1 and project_id = $2 and ${EDITABLE}`, [id, projectId])) await keepScript(id, f);
  return run(`update content_items set platform=$3, format=$4, pillar=$5, title=$6, hook=$7, script=$8, caption=$9, hashtags=$10, design_brief=$11, needs_shoot=($12 or booked), shot_list=$13, design=$14, reel=$15 ${extra}
    where id = $1 and project_id = $2 and ${EDITABLE}`,
    [id, projectId, f.platform, f.format, f.pillar, f.title, f.hook, f.script, f.caption, f.hashtags, f.design_brief, f.needs_shoot, f.shot_list, f.design, f.reel]);
}
export async function saveItem(id: string, projectId: string, fields: ContentFields, scheduledOn: string) {
  if (!ContentFields.safeParse(fields).success || !/^\d{4}-\d{2}-\d{2}$/.test(scheduledOn)) throw new RuleError("فيه خانة مش مظبوطة.");
  if (!await updateItem(id, projectId, fields)) throw new RuleError("القطعة دي عند العميل أو معتمدة، فمش هتتعدل دلوقتي.");
  await run("update content_items set scheduled_on = $3 where id = $1 and project_id = $2", [id, projectId, scheduledOn]);
}
export async function saveDesign(id: string, projectId: string, design: ContentFields["design"]) {
  if (!ContentFields.shape.design.safeParse(design).success) throw new RuleError("فيه خانة مش مظبوطة.");
  if (!await run(`update content_items set design = $3 where id = $1 and project_id = $2 and ${EDITABLE}`, [id, projectId, design])) throw new RuleError("القطعة دي عند العميل أو معتمدة، فمش هتتعدل دلوقتي.");
}
export async function startRewrite(id: string, projectId: string, instructions: string, auto = false): Promise<string> {
  if (!instructions.trim()) throw new RuleError("اكتب التعديل المطلوب.");
  mustBeActive(await mustProject(projectId));
  if (!await one(`select 1 from content_items where id = $1 and project_id = $2 and ${EDITABLE}`, [id, projectId]))
    throw new RuleError("القطعة دي عند العميل أو معتمدة، فمش هتتعدل دلوقتي.");
  return startJob(projectId, "rewrite", `rewrite:${id}`, { itemId: id, instructions: instructions.trim(), auto });
}
async function rewriteItem(job: Job) {
  const { itemId, instructions } = job.params;
  const p = await mustProject(job.project_id);
  const item = await one<Item>("select * from content_items where id = $1 and project_id = $2", [itemId, p.id]);
  const strategy = await latestStrategy(p.id);
  if (!item || !strategy) throw new RuleError("القطعة مش موجودة.");
  const fields = ContentFields.parse(item);
  const { playbook } = await getSettings();
  const photos = await photosFor(p.id);
  if (fields.design) fields.design.photo = photos.find((x) => x.id === fields.design!.photo)?.code ?? null;
  const film = isFilm(item.format), writer = await ai(), trends = film ? await trendsFor(p, writer) : "";
  const { value, usage } = await writer.rewrite(rewritePrompt(p, playbook, strategy.data, fields, photos, trends, instructions!), fields, instructions!);
  Object.assign(value, { format: item.format, reel: film ? value.reel ?? fields.reel : null });
  value.design = { ...withIds(value.design, photos), template: pickTemplate(value.design.template, value.design, []) };
  await recordUsage(p.id, "rewrite", usage);
  if (!await updateItem(item.id, p.id, value, job.params.auto ? ", status = 'client_review'" : "")) throw new RuleError("القطعة اتبعتت للعميل، فالتعديل ما اتحفظش.");
}
export const deleteItem = (id: string, projectId: string) =>
  run(`delete from content_items where id = $1 and project_id = $2 and ${EDITABLE}`, [id, projectId]);

/** Sends one item, or every item still with the team. */
export async function sendItems(projectId: string, id?: string) {
  const n = await run(`update content_items set status = 'client_review' where project_id = $1 and ($2::uuid is null or id = $2) and
    ${id ? EDITABLE : "status = 'draft'"}`, [projectId, id ?? null]);
  if (!n) throw new RuleError("مفيش محتوى جاهز للإرسال.");
  return n;
}
export async function answerItems(projectId: string, id: string | undefined, approve: boolean, note: string, films?: boolean): Promise<string | undefined> {
  if (!approve && (!id || !note.trim())) throw new RuleError("اكتب التعديل اللي محتاجه.");
  const n = await run(`update content_items set status = $3, client_note = $4 where project_id = $1 and ($2::uuid is null or id = $2) and status = 'client_review'
    and ($5::boolean is null or (format in ('ريل', 'ستوري')) = $5)`,
    [projectId, id ?? null, approve ? "approved" : "changes_requested", approve ? "" : note.trim(), films ?? null]);
  if (!n) throw new RuleError("المحتوى ده اتغير. حدّث الصفحة.");
  if (!approve) return autoRewrite(projectId, id!, note);
  await assignBooked(projectId);
}
export async function saveAsset(id: string, projectId: string, url: string) {
  if (!await run("update content_items set asset_url = $3 where id = $1 and project_id = $2 and status = 'approved'", [id, projectId, url]))
    throw new RuleError("الملف النهائي بيتضاف بعد ما العميل يعتمد القطعة.");
}
/** The client filmed a reel without us and hands over the video. */
export async function sendOwnVideo(id: string, projectId: string, url: string) {
  if (!await run("update content_items set asset_url = $3 where id = $1 and project_id = $2 and status = 'approved' and format = 'ريل' and not needs_shoot", [id, projectId, url]))
    throw new RuleError("اعتمد السكريبت الأول، وبعدها ابعت الفيديو.");
}
/** Designs the site draws are final files already. A reel still needs its edited video. */
export const DRAWN = "(design is not null and format in ('تصميم', 'كاروسيل'))";
export async function markPublished(id: string, projectId: string) {
  if (!await run(`update content_items set status = 'published' where id = $1 and project_id = $2 and status = 'approved' and (asset_url <> '' or ${DRAWN})`, [id, projectId]))
    throw new RuleError("ضيف لينك الملف النهائي الأول.");
}

// ---------- Brand ----------

export const getMedia = (projectId: string) => rows<Media>("select id, kind, note from media where project_id = $1 order by created_at, id", [projectId]);
const MAX_PHOTOS = 30;
/** The type comes from the file's own first bytes, not from what the browser said it is. */
export function imageType(b: Buffer): string | undefined {
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
}
export async function addMedia(projectId: string, kind: string, data: Buffer, note: string) {
  if (kind !== "logo" && kind !== "photo") throw new RuleError("اختار لوجو أو صورة.");
  const mime = imageType(data);
  if (!mime) throw new RuleError("الملف ده مش صورة. ارفع PNG أو JPG.");
  if (data.length > 1_000_000) throw new RuleError("الصورة كبيرة. جرب واحدة أصغر.");
  await transaction(async (tx) => {
    await run("select 1 from projects where id = $1 for update", [projectId], tx);
    if (kind === "logo") await run("delete from media where project_id = $1 and kind = 'logo'", [projectId], tx);
    else if ((await one<{ n: number }>("select count(*)::int as n from media where project_id = $1 and kind = 'photo'", [projectId], tx))!.n >= MAX_PHOTOS) throw new RuleError(`وصلت لأقصى عدد صور، وهو ${MAX_PHOTOS}. امسح صورة قديمة الأول.`);
    await run("insert into media (project_id, kind, mime, data, note) values ($1, $2, $3, $4, $5)", [projectId, kind, mime, data, note.trim().slice(0, 300)], tx);
  });
}
/** Changes how a design looks, not its words, until the piece is approved. */
export async function setLook(id: string, projectId: string, look: { template: string; style: string; photo: string | null }) {
  const { template, style } = Design.shape, { photo } = look;
  if (!template.unwrap().safeParse(look.template).success || !style.safeParse(look.style).success) throw new RuleError("الشكل ده مش موجود.");
  if (!await run(`update content_items set design = design || jsonb_build_object('template', $4::text, 'style', $5::text, 'photo', $3::text) where id = $1 and project_id = $2 and design is not null
    and status in ('draft', 'changes_requested', 'client_review') and ($3::text is null or exists (select 1 from media where id::text = $3 and project_id = $2 and kind = 'photo'))`, [id, projectId, photo, look.template, look.style]))
    throw new RuleError("التصميم ده اتعتمد أو الصورة اتمسحت. حدّث الصفحة.");
}
export const removeMedia = (id: string, projectId: string) => run("delete from media where id = $1 and project_id = $2", [id, projectId]);
export async function saveColors(projectId: string, colors: string[]) {
  if (colors.length !== 2 || colors.some((c) => !/^#[0-9a-f]{6}$/i.test(c))) throw new RuleError("اللون مش صحيح.");
  await run("update projects set colors = $2 where id = $1", [projectId, colors]);
}

// ---------- Filming bookings ----------

/** What a client has booked: the booking being checked, the last one's result, and paid reels with no script yet. */
export async function getFilming(projectId: string): Promise<{ pending?: Booking; last?: Booking["status"]; paid: number; left: number }> {
  const [list, used] = await Promise.all([rows<Booking>("select * from bookings where project_id = $1 order by created_at desc", [projectId]),
    one<{ n: number }>("select count(*)::int as n from content_items where project_id = $1 and booked", [projectId])]);
  const paid = list.filter((b) => b.status === "confirmed").reduce((n, b) => n + b.reels, 0);
  return { pending: list.find((b) => b.status === "pending"), last: list[0]?.status, paid, left: Math.max(0, paid - used!.n) };
}
export async function bookShoot(projectId: string, packId: string, reference: string) {
  mustBeActive(await mustProject(projectId));
  if (!reference) throw new RuleError("اكتب رقم العملية أو الرقم اللي حولت منه.");
  const pack = await one<ShootPack>("select * from shoot_packs where id = $1 and active", [packId]);
  if (!pack) throw new RuleError("العرض ده مبقاش متاح. اختار تاني.");
  if (!await run("insert into bookings (project_id, reels, price, currency, reference) values ($1,$2,$3,$4,$5) on conflict (project_id) where status = 'pending' do nothing",
    [projectId, pack.reels, pack.price, pack.currency, reference])) throw new RuleError("وصلنا حجزك قبل كده وبيتراجع.");
}
export async function answerBooking(id: string, projectId: string, arrived: boolean) {
  if (!await run("update bookings set status = $3 where id = $1 and project_id = $2 and status = 'pending'", [id, projectId, arrived ? "confirmed" : "rejected"])) throw new RuleError("الحجز ده اتراجع قبل كده.");
  if (arrived) await assignBooked(projectId);
}
/** Gives paid reels to the approved scripts that go out first. Runs again as more scripts are approved. */
async function assignBooked(projectId: string) {
  await transaction(async (tx) => {
    await one("select 1 from projects where id = $1 for update", [projectId], tx);
    await run(`update content_items set booked = true, needs_shoot = true where id in (
      select id from content_items where project_id = $1 and format = 'ريل' and status = 'approved' and not needs_shoot and shoot_id is null and asset_url = '' order by scheduled_on, id
      limit greatest(0, (select coalesce(sum(reels), 0) from bookings where project_id = $1 and status = 'confirmed') - (select count(*) from content_items where project_id = $1 and booked)))`, [projectId], tx);
  });
}

// ---------- Shoots ----------

const UNPLANNED = "project_id = $1 and needs_shoot and status = 'approved' and shoot_id is null and asset_url = ''";
export const itemsToShoot = (projectId: string) => rows<Item>(`select * from content_items where ${UNPLANNED} order by scheduled_on`, [projectId]);

export async function proposeShoot(projectId: string, startsAt: Date | null, location: string, notes: string) {
  if (!startsAt || startsAt < new Date()) throw new RuleError("اختار ميعاد جاي.");
  if (!location.trim()) throw new RuleError("اكتب مكان التصوير.");
  await transaction(async (tx) => {
    const shoot = (await one<{ id: string }>("insert into shoots (project_id, starts_at, location, notes) values ($1, $2, $3, $4) returning id",
      [projectId, startsAt, location.trim(), notes.trim()], tx))!;
    if (!await run(`update content_items set shoot_id = $2 where ${UNPLANNED}`, [projectId, shoot.id], tx)) throw new RuleError("مفيش محتوى معتمد مستني تصوير.");
  });
}
export async function moveShoot(id: string, projectId: string, startsAt: Date | null) {
  if (!startsAt || startsAt < new Date()) throw new RuleError("اختار ميعاد جاي.");
  if (!await run("update shoots set starts_at = $3, status = 'proposed', client_note = '' where id = $1 and project_id = $2 and status <> 'done'", [id, projectId, startsAt]))
    throw new RuleError("الجلسة دي خلصت.");
}
export async function answerShoot(id: string, projectId: string, confirm: boolean, note: string) {
  if (!confirm && !note.trim()) throw new RuleError("اكتب المواعيد اللي تناسبك.");
  if (!await run("update shoots set status = $3, client_note = $4 where id = $1 and project_id = $2 and status = 'proposed'",
    [id, projectId, confirm ? "confirmed" : "change_requested", confirm ? "" : note.trim()])) throw new RuleError("الجلسة دي اتغيرت. حدّث الصفحة.");
}
export async function finishShoot(id: string, projectId: string) {
  if (!await run("update shoots set status = 'done' where id = $1 and project_id = $2 and status = 'confirmed'", [id, projectId]))
    throw new RuleError("لازم العميل يأكد الميعاد الأول.");
}
