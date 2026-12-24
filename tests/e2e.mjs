// Walks the whole company workflow in a real browser against tests/stub.mjs.
import { createRequire } from "node:module"; import assert from "node:assert/strict";
const { chromium } = createRequire("/")("playwright"); const SHOTS = process.env.SHOTS, URL_ = "http://127.0.0.1:3110/";
const browser = await chromium.launch(); const errors = [];
async function open(viewport = { width: 1360, height: 850 }) {
  const ctx = await browser.newContext({ viewport, locale: "ar-EG", timezoneId: "Africa/Cairo" }), p = await ctx.newPage(); p.setDefaultTimeout(8000);
  await p.route(/supabase\.co/, async (r) => { const u = new URL(r.request().url()); if (u.pathname.startsWith("/realtime")) return r.abort(); try { await r.fulfill({ response: await r.fetch({ url: "http://127.0.0.1:3110" + u.pathname + u.search }) }); } catch {} });
  await p.route(/fonts\.g/, (r) => r.abort());
  p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => { if (m.type() === "error" && !/net::ERR|WebSocket|status of 4/.test(m.text())) errors.push(m.text()); });
  await p.goto(URL_); return p;
}
const login = async (p, u, w) => { await p.fill("#username", u); await p.fill("#password", w); await p.click("#submit"); await p.waitForSelector("#page h1"); };
const go = async (p, k) => { await p.goto(URL_ + "#/" + k); await p.waitForFunction(() => document.querySelector("#page h1") && !/جارٍ التحميل/.test(document.querySelector("#page").textContent)); };
const fill = async (p, v) => { for (const [k, x] of Object.entries(v)) { const f = p.locator("#f-" + k), t = await f.evaluate((e) => e.tagName); if (t === "SELECT") await f.selectOption({ label: x }); else await f.fill(String(x)); } };
const submit = async (p) => { await p.click("#frm .btn.primary"); await p.waitForSelector("#dlg:not([open])", { state: "attached" }); await p.waitForTimeout(350); };
const text = (p, s = "#page") => p.locator(s).innerText(); const has = async (p, t, s) => assert.ok((await text(p, s)).includes(t), `expected "${t}" in:\n${(await text(p, s)).slice(0, 1500)}`);
const shot = (p, n) => SHOTS && p.screenshot({ path: `${SHOTS}/${n}.png` });
const M = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date()).slice(0, 7);
const step = async (n, f) => { try { await f(); console.log("ok  ", n); } catch (e) { console.log("FAIL", n, "\n", e.message.slice(0, 1800)); process.exitCode = 1; await browser.close(); process.exit(1); } };

const o = await open(); let k;
await step("wrong password is refused, right one works", async () => { await shot(o, "login"); await o.fill("#username", "mars"); await o.fill("#password", "nope"); await o.click("#submit"); await o.waitForFunction(() => document.querySelector("#error").textContent); await login(o, "mars", "ownerpass1"); await has(o, "ابدأ من هنا"); });
await step("add Karim and Nermin", async () => {
  for (const [n, u, r, j] of [["كريم", "karim", "محرر فيديو", "مونتير"], ["نرمين", "nermin", "مدير", "مديرة سوشيال"]]) { await go(o, "team"); await o.click("#add"); await fill(o, { full_name: n, username: u, password: "staffpass1", role: r, job_title: j }); await submit(o); }
  await has(o, "كريم"); await has(o, "نرمين"); await o.click("#add"); await fill(o, { full_name: "x", username: "karim", password: "staffpass1" }); await o.click("#frm .btn.primary"); await o.waitForFunction(() => document.querySelector("#f-err").textContent.includes("مستخدم بالفعل")); await o.click("[data-close]");
});
await step("client with contract, services and responsibilities", async () => {
  await go(o, "clients"); await o.click("#add"); await fill(o, { name: "<b>كافيه لمة</b>", phone: "01000000000", industry: "مطاعم" }); await submit(o);
  assert.equal(await o.locator("#page table b b").count(), 0, "client name must be escaped"); await o.click("#page table a"); await o.waitForSelector("#as"); await o.click("#ed"); await fill(o, { name: "كافيه لمة" }); await submit(o);
  for (const [s, q, w] of [["ريلز", 8, "كريم"], ["تصميم بوست", 12, "نرمين"], ["تقرير أداء شهري", 1, "نرمين"]]) { await o.click("#as"); await fill(o, { service_id: s, monthly_qty: q, assignee_id: w }); await submit(o); }
  await o.click("#ct"); await fill(o, { monthly_fee: 15000, start_date: M + "-01", renewal_date: M + "-28" }); await submit(o); await has(o, "15,000");
  await o.click("#pl"); await o.waitForTimeout(900); await has(o, "محتوى الشهر (20)"); await has(o, "0 من 8"); await o.click("#pl"); await o.waitForTimeout(600); await has(o, "محتوى الشهر (20)"); await shot(o, "client");
});
await step("invoice, partial payment, overpayment refused", async () => {
  await go(o, "finance"); await o.click("[data-t=invoices]"); await o.waitForSelector("#gen"); await o.click("#gen"); await o.waitForSelector("[data-pay]"); await o.click("[data-pay]"); await fill(o, { amount: 10000, payment_method: "إنستاباي" }); await submit(o); await has(o, "5,000");
  await o.evaluate(() => (window.print = () => {})); await o.click("[data-pr]"); await o.emulateMedia({ media: "print" }); await has(o, "Mars Business Solutions", "#print"); await shot(o, "print"); await o.emulateMedia({ media: "screen" });
  await o.click("[data-pay]"); await o.locator("#f-amount").evaluate((e) => e.removeAttribute("max")); await fill(o, { amount: 6000 }); await o.click("#frm .btn.primary"); await o.waitForFunction(() => document.querySelector("#f-err").textContent.includes("المتبقي")); await o.click("[data-close]");
});
await step("expenses, ad budget kept out of profit", async () => {
  await o.click("#ex"); await fill(o, { title: "إيجار", amount: 2000, category: "إيجار ومرافق" }); await submit(o); await o.click("#in"); await fill(o, { title: "ميزانية إعلانات", amount: 4000, category: "ميزانية إعلانات عميل", client_id: "كافيه لمة" }); await submit(o); await o.click("#ex"); await fill(o, { title: "فاتورة نت", amount: 300, status: "مستحق" }); await submit(o);
  await o.click("[data-t=overview]"); await o.waitForSelector("#ch svg path"); await has(o, "8,000"); await has(o, "12,000"); await has(o, "300"); await shot(o, "finance");
  await o.click("[data-t=moves]"); await o.waitForSelector("#csv"); const [d] = await Promise.all([o.waitForEvent("download"), o.click("#csv")]); assert.match(d.suggestedFilename(), /mars-.*csv/);
});
await step("payroll: salary, advance, pay, undo", async () => {
  await go(o, "payroll"); const row = o.locator("tr", { hasText: "كريم" }); await row.locator("[data-rec]").click(); await fill(o, { base_salary: 6000 }); await submit(o);
  for (const [t, a] of [["سلفة", 1000], ["مكافأة", 500]]) { await o.click("#adj"); await fill(o, { user_id: "كريم", kind: t, amount: a }); await submit(o); }
  await has(o, "5,500"); await o.locator("tr", { hasText: "كريم" }).locator("[data-pay]").first().click(); await submit(o); await has(o, "اتصرف"); await shot(o, "payroll");
  await go(o, "finance"); await o.click("[data-t=overview]"); await o.waitForSelector("#ch svg path"); await has(o, "8,500"); await go(o, "payroll"); await o.click("[data-undo]"); await o.click("#yes"); await o.waitForSelector("[data-pay]"); await o.locator("[data-pay]").first().click(); await submit(o); await has(o, "اتصرف");
});
await step("tasks, ads, leads, projects, shoots", async () => {
  await go(o, "tasks"); await o.click("#add"); await fill(o, { title: "مونتاج إعلان رمضان", client_id: "كافيه لمة", assignee_id: "كريم", priority: "عاجلة", due_date: M + "-01" }); await submit(o); await o.click("#add"); await fill(o, { title: "سر المالك", assignee_id: "Owner" }); await submit(o); await has(o, "متأخرة");
  await go(o, "ads"); await o.click("#add"); await fill(o, { name: "حملة رسائل", client_id: "كافيه لمة", budget: 4000, spend: 1000, impressions: 50000, clicks: 1000, results: 100, revenue: 5000, status: "شغالة" }); await submit(o); await has(o, "5x"); await has(o, "2%"); await has(o, "10"); await shot(o, "ads");
  await go(o, "sales"); await o.click("#add"); await fill(o, { name: "عيادة نور", phone: "011", deal_value: 9000 }); await submit(o); await o.click("[data-l]"); await o.click("#cv"); await o.waitForSelector("#as"); await has(o, "عيادة نور");
  await go(o, "projects"); await o.click("#add"); await fill(o, { name: "هوية بصرية", progress: 40 }); await submit(o); await has(o, "40%");
  await go(o, "content"); await o.click("#adds"); await fill(o, { title: "تصوير المنيو", shoot_date: M + "-15", start_time: "14:00", owner_id: "كريم" }); await submit(o); await has(o, "تصوير المنيو"); await shot(o, "content");
  await go(o, "services"); await has(o, "ريلز"); await go(o, "log"); await has(o, "عميل"); await go(o, "me"); await has(o, "الإجازات");
});
await step("Karim: only his work, moves it, comments, own payslip", async () => {
  k = await open(); await login(k, "karim", "staffpass1"); const nav = await text(k, "#nav"); for (const x of ["المالية", "المرتبات", "العملاء", "الفريق", "سجل"]) assert.ok(!nav.includes(x), "nav shows " + x);
  await go(k, "tasks"); await has(k, "مونتاج إعلان رمضان"); assert.ok(!(await text(k)).includes("سر المالك")); await k.selectOption("[data-move]", "مراجعة"); await k.waitForTimeout(700); assert.equal(await k.locator('[data-lane="مراجعة"] .card').count(), 1);
  await k.click("[data-task]"); assert.ok(await k.locator("#f-title").isDisabled()); await fill(k, { link: "https://drive.google.com/x" }); await k.fill("#cmi", "اتسلم يا ريس"); await k.click("#cmf button"); await k.waitForFunction(() => document.querySelector("#cm").textContent.includes("اتسلم")); await submit(k);
  await go(k, "me"); await has(k, "5,500"); await has(k, "كافيه لمة"); await k.click("#punch"); await k.waitForTimeout(700); await has(k, "تسجيل انصراف"); await k.click("#lv"); await fill(k, { start_date: M + "-28", end_date: M + "-28" }); await submit(k); await has(k, "قيد المراجعة");
  await k.goto(URL_ + "#/finance"); await k.waitForTimeout(500); await has(k, "مش متاحة"); await go(k, "chat"); await k.fill("#si", "صباح الخير"); await k.click("#sf button"); await k.waitForSelector(".msg.me"); await shot(k, "karim");
});
await step("Karim publishes a reel, owner sees delivery move", async () => { await go(k, "content"); const reel = k.locator(".ev", { hasText: "ريلز" }).first(); await reel.click(); await fill(k, { status: "تم النشر" }); await submit(k); await go(o, "clients"); await o.click("#page table a:has-text('كافيه')"); await o.waitForSelector("#as"); await has(o, "1 من 8"); });
await step("Nermin: manager sees work but no money", async () => { const n = await open(); await login(n, "nermin", "staffpass1"); const nav = await text(n, "#nav"); assert.ok(nav.includes("العملاء") && !nav.includes("المالية") && !nav.includes("المرتبات")); await go(n, "clients"); await n.click("#page table a:has-text('كافيه')"); await n.waitForSelector("#as"); assert.ok(!(await text(n)).includes("15,000")); await go(n, "team"); await has(n, "كريم"); });
await step("owner approves leave, edits permissions, deactivates", async () => {
  await go(o, "team"); if (await o.locator("[data-lv]").count()) await o.locator("[data-lv]").first().click(); await o.waitForTimeout(600); await has(o, "مقبولة"); const r = o.locator("tr", { hasText: "karim" }); await r.locator("[data-pm]").click(); await o.check('[name="clients.edit"]'); assert.ok(await o.isChecked('[name="clients.view"]')); await o.click("#pf .primary"); await k.reload(); await k.waitForSelector("#page h1"); await has(k, "العملاء", "#nav");
  await go(o, "team"); await o.locator("tr", { hasText: "karim" }).locator("[data-pw]").click(); await fill(o, { password: "newpass123" }); await submit(o); await o.locator("tr", { hasText: "karim" }).locator("[data-e]").click(); await o.uncheck("#f-is_active"); await submit(o); await k.reload(); await k.waitForSelector("#login-view:not([hidden])");
});
await step("dashboard, phone layout, no sideways scroll, sign out", async () => {
  await go(o, "home"); await o.waitForSelector("#ch svg path"); await shot(o, "home"); await o.hover('[data-k="5"]'); assert.ok(await o.isVisible(".tip"));
  await o.setViewportSize({ width: 390, height: 844 }); for (const x of ["home", "tasks", "content", "clients", "ads", "finance", "payroll", "team", "me", "chat", "log", "services", "projects", "sales"]) { await go(o, x); const w = await o.evaluate(() => document.documentElement.scrollWidth); assert.ok(w <= 390, x + " is " + w + "px wide"); if (["home", "content", "finance", "payroll"].includes(x)) await shot(o, "m-" + x); }
  await o.click("#menu"); await shot(o, "m-menu"); await o.click("#out"); await o.waitForSelector("#login-view:not([hidden])");
});
assert.deepEqual(errors, []); console.log("ALL E2E PASSED"); await browser.close();
