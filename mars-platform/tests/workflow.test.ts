// Runs against an empty, migrated database given in TEST_DATABASE_URL. Never point it at real data.

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, beforeEach, test } from "node:test";

if (!process.env.TEST_DATABASE_URL) throw new Error("Set TEST_DATABASE_URL");
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.AI_PROVIDER = "demo";
const { pool, one, rows, run } = await import("../src/lib/db");
const flow = await import("../src/lib/workflow");
const { cairoTime } = await import("../src/lib/dates");
const { BRIEF_FIELDS, Plan, isPlan } = await import("../src/lib/schemas");
const math = await import("../src/lib/plan");
const site = await import("../src/lib/site");
const team = await import("../src/lib/team");
const { slots } = await import("../src/lib/levels");
const { pickTemplate } = await import("../src/lib/templates");
import type { TemplateKey } from "../src/lib/templates";

const rejects = (p: Promise<unknown>, text: RegExp) => assert.rejects(p, (e: Error) => e instanceof flow.RuleError && text.test(e.message));
const soon = () => new Date(Date.now() + 86_400_000);
const plan = { status: "active" as const, package_name: "تجربة", level: 1, posts_per_month: 6, reels_per_month: 3, shoots_per_month: 1, starts_on: "2027-01-31" };
const full = Object.fromEntries(BRIEF_FIELDS.map((f) => [f.key, `قيمة ${f.key}`]));

async function client() {
  const id = randomUUID();
  await run(`insert into "user" (id, name, email) values ($1, 'عميل', $2)`, [id, `${id}@test.example`]);
  return (await flow.projectFor(id)).id;
}
async function withPlan() {
  const id = await client();
  await flow.saveBrief(id, full);
  await flow.completeBrief(id);
  await flow.runJob((await flow.saveSubscription(id, plan))!);
  return { id, s: (await flow.latestStrategy(id))! };
}
async function withContent() {
  const { id, s } = await withPlan();
  await flow.sendStrategy(s.id, id);
  await flow.runJob((await flow.answerStrategy(s.id, id, true, ""))!);
  return { id, items: await flow.getItems(id) };
}
beforeEach(async () => {
  await run(`delete from "user" where email like '%@test.example'`);
  await run("delete from packages");
  await run("update settings set team_review = true");
});
after(() => pool.end());

test("interview fills the brief and closes only when the essentials are there", async () => {
  const id = await client();
  await rejects(flow.completeBrief(id), /ناقص/);
  const r = await flow.sendMessage(id, "كافيه زحل");
  assert.equal(r.brief.business_name, "كافيه زحل");
  assert.equal((await flow.getMessages(id)).length, 2);
  await flow.saveBrief(id, full);
  assert.equal(await flow.completeBrief(id), undefined, "no plan is written before the client subscribes");
  await rejects(flow.sendMessage(id, "كمان"), /اتعتمد/);
});

test("a message waits its turn, and a refused one leaves nothing behind", async () => {
  const id = await client();
  await run("insert into jobs (project_id, kind, lock_key) values ($1, 'interview', 'interview')", [id]);
  await rejects(flow.sendMessage(id, "أ"), /شغال/);
  assert.equal((await flow.getMessages(id)).length, 0);
});

test("nothing is generated without an active subscription", async () => {
  const id = await client();
  await flow.saveBrief(id, full);
  await flow.completeBrief(id);
  await rejects(flow.startStrategy(id), /الاشتراك/);
  await rejects(flow.startContent(id, 1), /الاشتراك/);
});

test("saving the subscription again does not write a second plan", async () => {
  const { id } = await withPlan();
  assert.equal(await flow.saveSubscription(id, plan), undefined);
  assert.equal((await rows("select 1 from strategies where project_id = $1", [id])).length, 1);
});

test("plan: draft, client review, changes, new version, approval", async () => {
  const { id, s } = await withPlan();
  await rejects(flow.answerStrategy(s.id, id, true, ""), /اتغيرت/); // the client can't approve a draft
  await flow.sendStrategy(s.id, id);
  await rejects(flow.saveStrategy(s.id, id, s.data), /عند العميل/);
  await rejects(flow.answerStrategy(s.id, id, false, " "), /اكتب/);
  await flow.answerStrategy(s.id, id, false, "ركزوا على الفطار");
  await flow.runJob(await flow.startStrategy(id, "ركزوا على الفطار"));
  const v2 = (await flow.latestStrategy(id))!;
  assert.deepEqual([v2.version, v2.status], [2, "draft"]);
  await rejects(flow.sendStrategy(s.id, id), /قبل كده/); // the old version is closed
  await flow.sendStrategy(v2.id, id);
  const job = await flow.answerStrategy(v2.id, id, true, "");
  assert.ok(job, "approval starts the content");
  await rejects(flow.startStrategy(id), /معتمدة/);
});

test("content: right amount, right dates, no repeats, edits only on the team's side", async () => {
  const { id, items } = await withContent();
  assert.equal(items.length, 6);
  assert.equal(items[0]!.scheduled_on, "2027-01-31");
  assert.ok(items.every((i) => i.scheduled_on <= "2027-03-01"));
  await rejects(flow.startContent(id, 1), /موجود/);
  const [a, b] = items as [typeof items[0], typeof items[0]];
  await rejects(flow.answerItems(id, a!.id, true, ""), /اتغير/);
  await flow.sendItems(id);
  await rejects(flow.saveItem(a!.id, id, a!, "2027-02-02"), /عند العميل/);
  await flow.answerItems(id, a!.id, false, "أقصر");
  await flow.runJob(await flow.startRewrite(a!.id, id, "أقصر"));
  const again = (await flow.getItems(id)).find((i) => i.id === a!.id)!;
  assert.match(again.caption, /أقصر/);
  await flow.sendItems(id, a!.id);
  await flow.answerItems(id, undefined, true, "");
  assert.ok((await flow.getItems(id)).every((i) => i.status === "approved"));
  await rejects(flow.markPublished(b!.id, id), /لينك/);
  await flow.saveAsset(b!.id, id, "https://drive.example.com/x");
  await flow.markPublished(b!.id, id);
});

test("shoots: only approved filmed items, confirmed by the client before they are done", async () => {
  const { id } = await withContent();
  await rejects(flow.proposeShoot(id, soon(), "القاهرة", ""), /مفيش محتوى/);
  assert.equal((await rows("select 1 from shoots where project_id = $1", [id])).length, 0, "a refused shoot leaves nothing behind");
  await flow.sendItems(id);
  await flow.answerItems(id, undefined, true, "");
  await rejects(flow.proposeShoot(id, new Date(0), "القاهرة", ""), /ميعاد/);
  await flow.proposeShoot(id, soon(), "القاهرة", "");
  assert.equal((await flow.itemsToShoot(id)).length, 0);
  const shoot = (await one<{ id: string }>("select id from shoots where project_id = $1", [id]))!;
  await rejects(flow.finishShoot(shoot.id, id), /يأكد/);
  await flow.answerShoot(shoot.id, id, false, "يوم الجمعة");
  await flow.moveShoot(shoot.id, id, soon());
  await flow.answerShoot(shoot.id, id, true, "");
  await flow.finishShoot(shoot.id, id);
});

test("one client can't act on another client's work", async () => {
  const { id, items } = await withContent();
  await flow.sendItems(id);
  const other = await client();
  await assert.rejects(flow.answerItems(other, items[0]!.id, true, ""));
  await assert.rejects(flow.answerStrategy((await flow.latestStrategy(id))!.id, other, false, "x"));
  await assert.rejects(flow.saveAsset(items[0]!.id, other, "https://a.example"));
  assert.ok((await flow.getItems(id)).every((i) => i.status === "client_review"));
});

test("a job that died is shown as failed and can be started again", async () => {
  const id = await client();
  await flow.saveBrief(id, full); await flow.completeBrief(id);
  await flow.saveSubscription(id, plan);
  await rejects(flow.startStrategy(id), /شغال/);
  await run("update jobs set beat_at = now() - interval '5 minutes' where project_id = $1", [id]);
  assert.equal((await flow.latestJobs(id))[0]!.status, "failed");
  await flow.runJob(await flow.startStrategy(id));
  assert.equal((await flow.latestJobs(id))[0]!.status, "done");
});

test("Cairo times are read with the right offset in winter and summer", () => {
  assert.equal(cairoTime("2027-01-15T14:00")!.toISOString(), "2027-01-15T12:00:00.000Z");
  assert.equal(cairoTime("2027-07-15T14:00")!.toISOString(), "2027-07-15T11:00:00.000Z");
  assert.equal(cairoTime("bad"), null);
});

test("a saved key is unreadable in storage and useless if tampered with", async () => {
  process.env.BETTER_AUTH_SECRET ??= "test-secret";
  const { encrypt, decrypt } = await import("../src/lib/secret");
  const stored = encrypt("sk-ant-example");
  assert.ok(!stored.includes("sk-ant") && !Buffer.from(stored, "base64").toString().includes("sk-ant"));
  assert.equal(decrypt(stored), "sk-ant-example");
  const b = Buffer.from(stored, "base64"); b[b.length - 1]! ^= 1;
  assert.equal(decrypt(b.toString("base64")), null);
});

// ---------- The AI running the journey by itself ----------

const autopilot = () => run("update settings set team_review = false");
async function paid() {
  await autopilot();
  const id = await client();
  const pack = (await one<{ id: string }>("insert into packages (name, price, period, level, posts_per_month, reels_per_month, shoots_per_month) values ('اختبار', 100, 'quarter', 2, 6, 2, 1) returning id"))!.id;
  await rejects(flow.submitPayment(id, pack, "01000000000", "123"), /ملف/);
  await flow.saveBrief(id, full);
  await flow.completeBrief(id);
  await flow.submitPayment(id, pack, "01000000000", "123");
  return { id, pack, payment: (await flow.pendingPayment(id))! };
}

test("payment: nothing starts before it is confirmed, then the plan reaches the client directly", async () => {
  const { id, pack, payment } = await paid();
  await rejects(flow.submitPayment(id, pack, "01000000000", "123"), /قبل كده/);
  await rejects(flow.startStrategy(id), /الاشتراك/);
  await rejects(flow.confirmPayment(payment.id, await client()), /اتراجعت/);
  const job = (await flow.confirmPayment(payment.id, id))!;
  await rejects(flow.confirmPayment(payment.id, id), /اتراجعت/);
  await flow.runJob(job);
  const p = (await flow.getProject(id))!;
  assert.deepEqual([p.status, p.posts_per_month, p.package_name], ["active", 6, "اختبار"]);
  assert.equal((await flow.latestStrategy(id))!.status, "client_review");
});

test("a rejected payment leaves the client unsubscribed and able to try again", async () => {
  const { id, pack, payment } = await paid();
  await flow.rejectPayment(payment.id, id);
  assert.equal((await flow.getProject(id))!.status, "lead");
  await flow.submitPayment(id, pack, "01000000000", "456");
});

test("changes are made by the AI, up to the limit, then a person takes over", async () => {
  const { id, payment } = await paid();
  await flow.runJob((await flow.confirmPayment(payment.id, id))!);
  for (let i = 0; i < 3; i++) await flow.runJob((await flow.answerStrategy((await flow.latestStrategy(id))!.id, id, false, "غيّر"))!);
  const s = (await flow.latestStrategy(id))!;
  assert.deepEqual([s.version, s.status], [4, "client_review"]);
  assert.equal(await flow.answerStrategy(s.id, id, false, "كمان"), undefined);
  assert.equal((await flow.latestStrategy(id))!.status, "changes_requested");
});

test("content goes straight to the client and comes back rewritten", async () => {
  const { id, payment } = await paid();
  await flow.runJob((await flow.confirmPayment(payment.id, id))!);
  await flow.runJob((await flow.answerStrategy((await flow.latestStrategy(id))!.id, id, true, ""))!);
  const item = (await flow.getItems(id))[0]!;
  assert.equal(item.status, "client_review");
  await flow.runJob((await flow.answerItems(id, item.id, false, "أقصر"))!);
  const again = (await flow.getItems(id)).find((i) => i.id === item.id)!;
  assert.equal(again.status, "client_review");
  assert.match(again.caption, /أقصر/);
});

test("account manager: answers, starts a change, and hands over to people", async () => {
  const { id, payment } = await paid();
  assert.equal((await flow.sendSupport(id, "أهلا")).job, undefined);
  assert.match((await flow.sendSupport(id, "عدل الخطة")).reply, /عدل|التعديل/); // no plan yet: nothing breaks
  await flow.runJob((await flow.confirmPayment(payment.id, id))!);
  await flow.runJob((await flow.sendSupport(id, "عدل الخطة وركز على الفطار")).job!);
  assert.equal((await flow.latestStrategy(id))!.version, 2);
  await flow.answerStrategy((await flow.latestStrategy(id))!.id, id, true, "");
  const refused = await flow.sendSupport(id, "عدل الخطة تاني");
  assert.match(refused.reply, /ما اتنفذش/);
  await flow.sendSupport(id, "عايز حد من الفريق يكلمني");
  assert.equal((await rows("select 1 from team_requests where project_id = $1", [id])).length, 1);
  assert.equal((await flow.getMessages(id)).length, 0, "the two chats stay apart");
});

// ---------- The plan document ----------

test("the plan has every section of the deck, and what was paid is counted for the 90 days", async () => {
  const { id, payment } = await paid();
  await flow.runJob((await flow.confirmPayment(payment.id, id))!);
  const plan = Plan.parse((await flow.latestStrategy(id))!.data);
  assert.deepEqual([plan.fee, plan.currency, plan.weeks.length, plan.phases.length], [100, "EGP", 14, 4]);
  assert.ok(plan.weeks.every((w) => math.phaseOf(plan, w.week) >= 0), "every week belongs to a phase");
  assert.equal(math.investment(plan).total, math.investment(plan).ads + 100);
  const bars = math.monthlySales(plan), sales = math.salesOf(math.expected(plan)!);
  assert.ok(Math.abs(bars.reduce((n, b) => n + b.online + b.branches, 0) - sales.total) <= 3);
});

test("totals are worked out by the site, and percentages always make 100", async () => {
  assert.deepEqual(math.salesOf({ name: "", orders: 90, order_value: 2000, visits: 180, visit_rate: 25, visit_value: 1000, basis: "" }), { online: 180000, buyers: 45, branches: 45000, total: 225000 });
  assert.deepEqual(math.toHundred([1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(math.toHundred([50, 30, 40]).reduce((a, b) => a + b, 0), 100);
  assert.deepEqual(math.toHundred([0, 0]), [0, 0]);
  const { s, id } = await withPlan();
  assert.ok(isPlan(s.data));
  await flow.saveStrategy(s.id, id, { ...s.data, pillars: s.data.pillars.map((p) => ({ ...p, percent: 40 })) });
  const saved = (await flow.latestStrategy(id))!.data;
  assert.equal(saved.pillars.reduce((n, p) => n + ("percent" in p ? p.percent : 0), 0), 100);
});

test("the calendar knows the seasons and the thirteen weeks", () => {
  assert.equal(math.weekRange("2027-01-01", 0), "25 ديسمبر – 31 ديسمبر");
  assert.equal(math.weekRange("2027-01-01", 13), "26 مارس – 31 مارس");
  const names = math.occasions("2027-01-01", 90).map((o) => `${o.date} ${o.name}`);
  assert.ok(names.includes("2027-02-08 بداية رمضان (فلكيا)"), names.join());
  assert.ok(names.includes("2027-03-21 عيد الأم"));
  assert.deepEqual(math.occasions("2027-11-20", 10).map((o) => o.date), ["2027-11-26"]);
});

test("reopening the questions lets the client answer more, then writes a new plan", async () => {
  const { id, payment } = await paid();
  await flow.runJob((await flow.confirmPayment(payment.id, id))!);
  const first = (await flow.latestStrategy(id))!;
  await flow.reopenBrief(id);
  await rejects(flow.reopenBrief(id), /مفتوح/);
  await rejects(flow.answerStrategy(first.id, id, true, ""), /ملف نشاطك/);
  await flow.runJob((await flow.completeBrief(id))!);
  const second = (await flow.latestStrategy(id))!;
  assert.deepEqual([second.version, second.status], [2, "client_review"]);
  await flow.answerStrategy(second.id, id, true, "");
  await rejects(flow.reopenBrief(id), /معتمدة/);
});

test("the package decides how many reels and designs a month has, and every piece has a design", async () => {
  const id = await client();
  await flow.saveBrief(id, full);
  await flow.completeBrief(id);
  await flow.runJob((await flow.saveSubscription(id, { ...plan, posts_per_month: 35, reels_per_month: 20 }))!);
  const s = (await flow.latestStrategy(id))!;
  assert.ok(isPlan(s.data) && s.data.level === 1);
  assert.equal(s.data.content.mix.find((m) => m.format === "ريل")!.count, 20);
  assert.equal(s.data.content.mix.reduce((n, m) => n + m.count, 0), 35);
  await flow.sendStrategy(s.id, id);
  await flow.runJob((await flow.answerStrategy(s.id, id, true, ""))!);
  const items = await flow.getItems(id);
  assert.deepEqual([items.length, items.filter((i) => i.format === "ريل").length], [35, 20]);
  assert.ok(items.every((i) => i.design!.slides.length && i.caption && i.hashtags.length));
  await rejects(flow.saveSubscription(id, { ...plan, reels_per_month: 7 }), /الريلز/);
  await flow.sendItems(id); await flow.answerItems(id, undefined, true, "");
  await flow.markPublished(items.find((i) => i.format === "تصميم")!.id, id); // the drawn design is the final file
  await rejects(flow.markPublished(items.find((i) => i.format === "ريل")!.id, id), /لينك/);
});

test("counts: reels are spread over the month and the mix always adds up", () => {
  for (const [posts, reels] of [[35, 20], [26, 14], [20, 10], [1, 0], [5, 5], [60, 1]] as const) {
    const days = slots(posts, reels);
    assert.deepEqual([days.length, days.filter((d) => d.reel).length], [posts, reels]);
    assert.ok(days.every((d) => d.day >= 1 && d.day <= 30));
    for (const mix of [[], [{ format: "كاروسيل" as const, count: 9 }], [{ format: "تصميم" as const, count: 3 }, { format: "كاروسيل" as const, count: 2 }, { format: "ستوري" as const, count: 8 }]])
      assert.equal(math.fixMix(mix, posts, reels).reduce((n, m) => n + m.count, 0), posts);
  }
});

test("brand pictures: real images only, one logo, and no reach into another client", async () => {
  const id = await client(), other = await client();
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]);
  await rejects(flow.addMedia(id, "photo", Buffer.from("<svg onload=alert(1)>"), ""), /مش صورة/);
  await rejects(flow.addMedia(id, "photo", Buffer.concat([png, Buffer.alloc(1_000_000)]), ""), /كبيرة/);
  await flow.addMedia(id, "logo", png, ""); await flow.addMedia(id, "logo", png, "");
  await flow.addMedia(id, "photo", png, "المكان");
  const media = await flow.getMedia(id);
  assert.deepEqual(media.map((m) => m.kind).sort(), ["logo", "photo"]);
  assert.equal(await flow.removeMedia(media[0]!.id, other), 0);
  const { id: mine, items } = await withContent();
  await flow.addMedia(mine, "photo", png, "المنتج");
  const [photo] = await flow.getMedia(mine);
  await rejects(flow.setLook(items[0]!.id, mine, { template: "poster", style: "dark", photo: media.find((m) => m.kind === "photo")!.id }), /اتمسحت/); // another client's photo
  await flow.setLook(items[0]!.id, mine, { template: "poster", style: "dark", photo: photo!.id });
  assert.equal((await flow.getItems(mine))[0]!.design!.photo, photo!.id);
  await flow.setLook(items[0]!.id, mine, { template: "poster", style: "dark", photo: null });
  assert.equal((await flow.getItems(mine))[0]!.design!.photo, null);
  assert.equal((await flow.getItems(mine))[0]!.design!.template, "poster");
  await rejects(flow.setLook(items[0]!.id, mine, { template: "nope", style: "dark", photo: null }), /مش موجود/);
  await rejects(flow.saveColors(id, ["red", "#000000"]), /اللون/);
  await flow.saveColors(id, ["#0b5d3b", "#f2c14e"]);
});

test("scripts: every reel has one, and the client can change it until it is filmed", async () => {
  await run("update settings set team_review = false");
  const id = await client();
  await flow.saveBrief(id, full); await flow.completeBrief(id);
  await flow.runJob((await flow.saveSubscription(id, plan))!);
  await flow.runJob((await flow.answerStrategy((await flow.latestStrategy(id))!.id, id, true, ""))!);
  const items = await flow.getItems(id), reels = items.filter((i) => i.format === "ريل"), get = async (x: string) => (await flow.getItems(id)).find((i) => i.id === x)!;
  assert.ok(items.every((i) => (i.format === "ريل") === !!i.reel));
  const r = reels[0]!, other = await client();
  await rejects(flow.pickHook(r.id, other, 0), /اتغير/);
  await flow.pickHook(r.id, id, 0);
  let now = await get(r.id);
  assert.deepEqual([now.hook, now.reel!.hooks[0]], [r.reel!.hooks[0], r.hook]);
  await rejects(flow.saveScript(r.id, id, "هوك", { ...r.reel, scenes: [] }), /مشهد/);
  await rejects(flow.saveScript(items.find((i) => i.format !== "ريل")!.id, id, "هوك", r.reel), /مش هيتغير/);
  await flow.saveScript(r.id, id, "هوك جديد", r.reel);
  const versions = await flow.getVersions(r.id, id);
  assert.equal(versions.length, 2);
  await rejects(flow.restoreScript(r.id, other, versions[1]!.id), /مش موجودة/);
  await flow.restoreScript(r.id, id, versions[1]!.id);
  assert.equal((await get(r.id)).hook, r.hook);

  // Approving the scripts leaves the posts waiting, and an approved script can still be made stronger
  await flow.answerItems(id, undefined, true, "", true);
  assert.ok((await flow.getItems(id)).every((i) => i.status === (i.reel ? "approved" : "client_review")));
  await flow.runJob((await flow.renewScript(r.id, id, ""))!);
  now = await get(r.id);
  assert.equal(now.status, "client_review"); assert.match(now.reel!.why, /تعديل/);
  await flow.answerItems(id, r.id, true, "");
  await flow.proposeShoot(id, soon(), "المكان", "");
  const shoot = (await one<{ id: string }>("select id from shoots where project_id = $1", [id]))!;
  await flow.answerShoot(shoot.id, id, true, ""); await flow.finishShoot(shoot.id, id);
  await rejects(flow.saveScript(r.id, id, "متأخر", r.reel), /اتصور/);
  await rejects(flow.renewScript(r.id, id, ""), /اتصور/);
});

test("filming is booked apart: paid reels go to the first approved scripts, and no further", async () => {
  await run("update settings set team_review = false");
  const id = await client(), other = await client(), pack = (await one<{ id: string }>("insert into shoot_packs (reels, price) values (2, 1000) returning id"))!.id;
  await flow.saveBrief(id, full); await flow.completeBrief(id);
  await rejects(flow.bookShoot(id, pack, "1"), /مش مفعل/);
  await flow.runJob((await flow.saveSubscription(id, { ...plan, posts_per_month: 8, reels_per_month: 4, shoots_per_month: 0 }))!);
  await flow.runJob((await flow.answerStrategy((await flow.latestStrategy(id))!.id, id, true, ""))!);
  const reels = async () => (await flow.getItems(id)).filter((i) => i.format === "ريل");
  assert.ok((await reels()).every((i) => !i.needs_shoot && i.shot_list.length));
  await flow.bookShoot(id, pack, "1"); await rejects(flow.bookShoot(id, pack, "2"), /قبل كده/);
  const booking = (await flow.getFilming(id)).pending!;
  await rejects(flow.answerBooking(booking.id, other, true), /اتراجع/);
  await flow.answerBooking(booking.id, id, true); await rejects(flow.answerBooking(booking.id, id, true), /اتراجع/);
  assert.equal((await flow.getFilming(id)).left, 2, "nothing is approved yet");
  const [a, b, c] = await reels();
  await flow.answerItems(id, c!.id, true, ""); await flow.answerItems(id, undefined, true, "");
  const booked = (await reels()).filter((i) => i.booked);
  assert.deepEqual(booked.map((i) => i.id).sort(), [a!.id, c!.id].sort());
  assert.equal((await flow.getFilming(id)).left, 0);
  await rejects(flow.sendOwnVideo(a!.id, id, "https://x.example/v"), /اعتمد/);
  await rejects(flow.sendOwnVideo(b!.id, other, "https://x.example/v"), /اعتمد/);
  await flow.sendOwnVideo(b!.id, id, "https://x.example/v");
  // A rewrite keeps the reel booked
  await flow.runJob((await flow.renewScript(a!.id, id, ""))!); await flow.answerItems(id, a!.id, true, "");
  assert.equal((await flow.itemsToShoot(id)).length, 2);
  await flow.proposeShoot(id, soon(), "المكان", "");
  assert.equal((await reels()).filter((i) => i.shoot_id).length, 2);
});

test("a visitor's enquiry is checked, kept, and can't be repeated endlessly", async () => {
  await run("delete from leads");
  const ask = { name: "سارة", phone: "٠١٠٠ ٠٠٠ ٠٠٠١", business: "كافيه", need: "ads", message: "" };
  await rejects(site.addLead({ ...ask, name: "" }), /الاسم/);
  for (const phone of ["123", "abc01000000001", ""]) await rejects(site.addLead({ ...ask, phone }), /رقم/);
  await site.addLead(ask); await site.addLead({ ...ask, need: "something-else" }); await site.addLead(ask);
  await rejects(site.addLead(ask), /سبق أن استلمنا/);
  const leads = await site.getLeads();
  assert.deepEqual(leads.map((l) => l.phone), Array(3).fill("01000000001"));
  assert.deepEqual(leads.map((l) => l.need).sort(), ["", "ads", "ads"], "only needs from the form are kept");
  await site.setLead(leads[0]!.id, "closed");
  assert.equal(await site.newLeads(), 2);
  await rejects(site.setLead(leads[0]!.id, "nope"), /حالة/);
  await run("delete from leads");
});

test("WhatsApp links get the country code", () => {
  assert.equal(site.whatsappLink("01000000001"), "https://wa.me/201000000001");
  assert.equal(site.whatsappLink("+966500000001"), "https://wa.me/966500000001");
  assert.equal(site.whatsappLink("00201000000001"), "https://wa.me/201000000001");
});

test("only real pictures go on the public site", async () => {
  await run("delete from works");
  const work = { title: "كتالوج", brand: "", service: "design", url: "", data: Buffer.from("<svg onload=alert(1)>") };
  await rejects(site.addWork(work), /مش صورة/);
  const data = Buffer.from([0xff, 0xd8, 0xff, 0]);
  await rejects(site.addWork({ ...work, data, service: "x" }), /الخدمة/);
  await site.addWork({ ...work, data });
  assert.equal((await site.getWorks("design")).length, 1);
  assert.equal((await site.getWorks("ads")).length, 0);
  await site.removeWork((await site.getWorks())[0]!.id);
});

test("each job opens its own areas only, and the owner can't be touched from the team page", async () => {
  const mail = `${randomUUID()}@test.example`, m = (jobs: string[], role = "team") => ({ role, jobs }) as Parameters<typeof team.can>[0];
  assert.ok(team.can(m([], "admin"), "plan") && !team.can(m(["writer"], "client"), "plan"), "jobs mean nothing on a client's account");
  const open = (job: string) => (["clientInfo", "clientEdit", "plan", "pieces", "pieceEdit", "design", "brand", "library", "shoots", "leads"] as const).filter((a) => team.can(m([job]), a)).join();
  assert.equal(open("designer"), "pieces,design,brand,library");
  assert.equal(open("writer"), "clientInfo,plan,pieces,pieceEdit,design");
  assert.equal(open("sales"), "clientInfo,clientEdit,shoots,leads");
  await rejects(team.addMember("سارة", mail, [], "h"), /وظيفة/);
  await rejects(team.addMember("سارة", mail, ["admin"], "h"), /الوظيفة/);
  await team.addMember("سارة", mail.toUpperCase(), ["designer"], "h");
  await rejects(team.addMember("سارة", mail, ["sales"], "h"), /فيه حساب/);
  const s = (await team.getTeam()).find((x) => x.email === mail)!;
  await team.setJobs(s.id, ["sales", "writer"]);
  assert.deepEqual((await team.getMember(s.id))!.jobs, ["sales", "writer"]);
  for (const role of ["client", "admin"]) {
    const other = randomUUID(); await run(`insert into "user" (id, name, email, role) values ($1, 'x', $2, $3)`, [other, `${other}@test.example`, role]);
    await rejects(team.setJobs(other, ["sales"]), /الفريق/); await rejects(team.removeMember(other), /الفريق/); await rejects(team.setMemberPassword(other, "h"), /الفريق/);
  }
  await team.removeMember(s.id);
  assert.equal(await team.getMember(s.id), undefined);
});

test("a designer changes the design only, and only while the piece is open", async () => {
  const { id, items } = await withContent(), i = items.find((x) => x.design)!;
  const design = { ...i.design!, cta: "احجز دلوقتي" };
  await flow.saveDesign(i.id, id, design);
  const now = (await flow.getItems(id)).find((x) => x.id === i.id)!;
  assert.equal(now.design!.cta, "احجز دلوقتي"); assert.equal(now.caption, i.caption);
  await rejects(flow.saveDesign(i.id, id, { ...design, style: "x" as "color" }), /مش مظبوطة/);
  await flow.sendItems(id, i.id);
  await rejects(flow.saveDesign(i.id, id, design), /مش هتتعدل/);
});

test("a look is only used when the words fill it, and looks don't repeat", () => {
  const of = (big: string, lines: string[]) => ({ slides: [{ big, title: "ليه الناس بترجع لنا", lines }] });
  assert.equal(pickTemplate("number", of("15", []), []), "number");
  assert.notEqual(pickTemplate("number", of("", []), []), "number");
  assert.notEqual(pickTemplate("poster", of("", []), ["poster"]), "poster");
  assert.notEqual(pickTemplate(undefined, of("15", []), ["classic", "magazine", "poster", "arch", "frame", "number", "split", "blocks", "gradient"]), "ticket");
  const used: TemplateKey[] = []; for (let i = 0; i < 8; i++) used.push(pickTemplate("magazine", of("", ["سطر", "سطر"]), used));
  for (let i = 2; i < 8; i++) assert.equal(new Set(used.slice(i - 2, i + 1)).size, 3);
});
