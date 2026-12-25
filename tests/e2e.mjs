// Walks through a real month in a browser. Needs an empty migrated database and the app running:
//   BASE_URL=http://localhost:3000 INVITE=/invite/... DATABASE_URL=... npm test
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import pg from "pg";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE_URL ?? "http://localhost:3000", SHOTS = new URL("./shots/", import.meta.url).pathname;
await mkdir(SHOTS, { recursive: true });
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect();
pg.types.setTypeParser(1700, Number); pg.types.setTypeParser(20, Number);
const val = async (sql, a = []) => Object.values((await db.query(sql, a)).rows[0] ?? {})[0];
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date()), month = `${today.slice(0, 7)}-01`;
const browser = await chromium.launch(), problems = [];
async function person(mobile) {
  const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: "ar-EG" } : { viewport: { width: 1360, height: 860 }, locale: "ar-EG" });
  const p = await ctx.newPage(); p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => problems.push(`${p.url()}: ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error" && !/status of 404/.test(m.text())) problems.push(`${p.url()}: ${m.text()}`); });
  return p;
}
const go = (p, path) => p.goto(BASE + path, { waitUntil: "networkidle" });
const dlg = (p) => p.locator("dialog[open]");
const click = (p, name, scope = p) => scope.getByRole("button", { name, exact: true }).first().click();
const toast = (p, text) => p.locator(".toasts p", { hasText: text }).waitFor();
/** Opens a dialog, fills it by field name, submits, and expects a message (or an error). */
async function fill(p, open, data, submit, { ok, error, scope = p } = {}) {
  if (open) await click(p, open, scope);
  const d = dlg(p); await d.waitFor();
  for (const [k, v] of Object.entries(data)) {
    const el = d.locator(`[name="${k}"]`).first(), tag = await el.evaluate((e) => (e.tagName === "SELECT" ? "select" : e.type));
    if (tag === "select") await el.selectOption(typeof v === "string" ? { label: v } : v); else if (tag === "checkbox") await el.setChecked(v); else if (tag === "radio") await d.locator(`label:has([name="${k}"][value="${v}"])`).click(); else await el.fill(String(v));
  }
  await click(p, submit, d);
  if (error) { await d.locator(".error", { hasText: error }).waitFor(); return; }
  await toast(p, ok ?? ""); await d.waitFor({ state: "detached" });
}
const url = async (scope) => { const i = scope.locator(".share-link input").first(); for (let n = 0; n < 50; n++) { const v = await i.inputValue(); if (v.startsWith("http")) return v; await new Promise((r) => setTimeout(r, 100)); } throw new Error("no link"); };
const step = (s) => console.log("•", s);

step("the owner's invite works once, and sign-in is checked");
const boss = await person();
await go(boss, "/"); assert.match(boss.url(), /\/login$/);
await go(boss, process.env.INVITE);
await boss.fill("[name=name]", "عمر المدير"); await boss.fill("[name=password]", "mars-pass-1"); await boss.fill("[name=again]", "different-1"); await click(boss, "احفظ وادخل");
await boss.getByText("كلمتين السر مش زي بعض").waitFor(); assert.equal(await boss.inputValue("[name=name]"), "عمر المدير");
await boss.fill("[name=again]", "mars-pass-1"); await click(boss, "احفظ وادخل"); await boss.getByRole("heading", { name: "أهلًا عمر" }).waitFor();
await boss.screenshot({ path: `${SHOTS}first-run.png`, fullPage: true });
const stranger = await person();
await go(stranger, process.env.INVITE); await stranger.getByText("الرابط ده مش شغال").waitFor();
await go(stranger, "/login"); await stranger.screenshot({ path: `${SHOTS}login.png` });
await stranger.fill("[name=username]", "mars"); await stranger.fill("[name=password]", "wrong"); await click(stranger, "ادخل"); await stranger.getByText("اسم المستخدم أو كلمة السر غلط").waitFor();
for (const path of ["/", "/finance", "/team", "/clients"]) { await go(stranger, path); assert.match(stranger.url(), /\/login$/); }
for (const path of ["/api/backup", "/api/export", "/c/nope", "/i/nope"]) assert.equal((await stranger.request.get(BASE + path)).status(), 404, path);

step("team: salaries, permissions and an invite for Karim");
await go(boss, "/team");
const card = (p, name) => p.locator(".panel", { has: p.getByRole("heading", { name }) });
await fill(boss, "تعديل", { base_salary: "٩٠٠٠", title: "مونتير ومصور", phone: "01001234567" }, "احفظ", { ok: "اتحفظ", scope: card(boss, "كريم") });
await fill(boss, "تعديل", { base_salary: 8000, title: "كاتبة محتوى" }, "احفظ", { ok: "اتحفظ", scope: card(boss, "نرمين") });
assert.equal(await val("select base_salary from users where username = 'karim'"), 9000);
await click(boss, "رابط الدخول", card(boss, "كريم")); await click(boss, "اعمل رابط دخول", dlg(boss));
const link = await url(dlg(boss)); assert.match(link, /\/invite\/.{30,}/); await click(boss, "اقفل", dlg(boss));
const karim = await person(true);
await karim.goto(link); await karim.fill("[name=password]", "karim-pass"); await karim.fill("[name=again]", "karim-pass"); await click(karim, "احفظ وادخل"); await karim.getByRole("heading", { name: "أهلًا كريم" }).waitFor();
for (const path of ["/finance", "/invoices", "/payroll", "/reports", "/team", "/settings", "/sales", "/ads", "/services"]) { await go(karim, path); await karim.getByText("الصفحة دي مش موجودة").waitFor(); }
assert.equal((await karim.request.get(`${BASE}/api/backup`)).status(), 404);

step("a client, the contract, and the month made from it");
await go(boss, "/clients");
await fill(boss, "عميل جديد", { name: "مطعم البلد", industry: "مطعم", phone: "01112223334", monthly_fee: 12000, billing_day: 5, link_url: "javascript:alert(1)" }, "ضيف العميل", { error: "رابط" });
await dlg(boss).locator("[name=link_url]").first().fill("facebook.com/elbalad"); await click(boss, "ضيف العميل", dlg(boss)); await boss.waitForURL(/clients\/\d+\?tab=contract/);
const client = boss.url().match(/clients\/(\d+)/)[1];
for (const [s, qty, w, m] of [["ريلز", 4, "نرمين", "كريم"], ["تصميم بوستات", 6, "نرمين", "كريم"], ["جلسات تصوير", 1, null, "كريم"], ["تقرير الأداء الشهري", 1, null, "نرمين"]])
  await fill(boss, "ضيف خدمة", { service_id: s, qty, ...(w && { writer_id: w }), maker_id: m }, "ضيف للعقد", { ok: "اتحفظ في العقد" });
await boss.screenshot({ path: `${SHOTS}contract.png`, fullPage: true });
await click(boss, "جهز شغل الشهر"); await toast(boss, "اتضاف 12 عنصر");
await click(boss, "جهز شغل الشهر"); await toast(boss, "متجهز قبل كده");
assert.equal(await val("select count(*) from content"), 10); assert.equal(await val("select count(*) from shoots"), 1);
assert.equal(await val("select count(*) from content where publish_on < $1 or date_trunc('month', publish_on) <> $2", [today, month]), 0);

step("one reel from idea to published, with the internal review and the client in between");
const reel = await val("select id from content where format = 'reel' order by id limit 1");
await go(boss, `/content/${reel}`);
await fill(boss, "تعديل", { title: "سر الكبدة", idea: "الشيف بيحكي السر", script: "ليه كبدتنا مختلفة؟\nعشان...", caption: "جرب الفرق بنفسك" }, "احفظ", { ok: "اتحفظ" });
await click(boss, "الفكرة جاهزة"); await toast(boss, "كتابة"); await click(boss, "الكتابة خلصت"); await toast(boss, "تصوير");
await go(boss, "/shoots"); await boss.getByText("محتاج ميعاد").waitFor();
await fill(boss, "تعديل", { on_date: today, at_time: "15:30", location: "وسط البلد", notes: "كاميرتين ومايك" }, "احفظ", { ok: "اتحفظ" });
await go(boss, `/content/${reel}`); const shoot = await val("select id from shoots");
await fill(boss, "تعديل", { shoot_id: { value: String(shoot) } }, "احفظ", { ok: "اتحفظ" });
await go(karim, "/shoots"); await karim.screenshot({ path: `${SHOTS}m-shoots.png`, fullPage: true });
await click(karim, "اتصور"); await toast(karim, "ريل واحد راح للمونتاج");
await go(karim, "/"); await karim.getByText("سر الكبدة").first().waitFor(); await karim.screenshot({ path: `${SHOTS}m-home-karim.png`, fullPage: true });
await go(karim, `/content/${reel}`); await click(karim, "ابعته للمراجعة"); await toast(karim, "مراجعة داخلية"); await karim.getByText("مستني حد عنده صلاحية").waitFor();
await karim.getByLabel("المرحلة").selectOption("published"); await toast(karim, "لازم حد عنده صلاحية"); assert.equal(await val("select stage from content where id = $1", [reel]), "review");
await go(boss, "/"); await boss.getByText("محتوى مستني مراجعتك").waitFor();
await go(boss, `/content/${reel}`); await click(boss, "اعتمده وابعته للعميل"); await toast(boss, "عند العميل");
const share = new URL(await url(boss)).pathname, guest = await person(true);
await go(guest, share); await guest.getByText("سر الكبدة").waitFor(); assert.equal(await guest.getByText("الشيف بيحكي السر").count(), 0, "the internal idea is not shown to the client");
await guest.screenshot({ path: `${SHOTS}m-client-page.png`, fullPage: true });
await fill(guest, "محتاج تعديل", { note: "كبّر اللوجو" }, "ابعت التعديل", { ok: "وصلنا التعديل" });
await go(karim, `/content/${reel}`); await karim.getByText("كبّر اللوجو").first().waitFor(); await click(karim, "ابعته للمراجعة"); await toast(karim, "مراجعة");
await go(boss, `/content/${reel}`); await click(boss, "اعتمده وابعته للعميل"); await toast(boss, "عند العميل");
await go(guest, share); await click(guest, "موافق"); await toast(guest, "اتسجلت موافقتك");
await go(boss, `/content/${reel}`); await click(boss, "اتنشر"); await toast(boss, "اتنشر"); assert.equal(await val("select published_on from content where id = $1", [reel]) !== null, true);
await boss.screenshot({ path: `${SHOTS}piece.png`, fullPage: true });

step("calendar and board: dragging saves");
await go(boss, "/content");
const post = await val("select id from content where format = 'post' order by id limit 1"), last = `${today.slice(0, 7)}-${new Date(+today.slice(0, 4), +today.slice(5, 7), 0).getDate()}`;
await boss.locator(`.month [draggable] a[href="/content/${post}"]`).dragTo(boss.locator(".month > section:not([data-out])").last()); await toast(boss, "اتنقل ليوم");
assert.equal(await val("select publish_on::text from content where id = $1", [post]), last);
await boss.screenshot({ path: `${SHOTS}calendar.png`, fullPage: true });
await boss.setViewportSize({ width: 1360, height: 1500 }); // no scrolling while a card is held
await go(boss, "/content?view=board"); await boss.locator(".card", { has: boss.locator(`a[href="/content/${post}"]`) }).dragTo(boss.locator(".board > section").nth(1)); await toast(boss, "كتابة");
assert.equal(await val("select stage from content where id = $1", [post]), "script"); await boss.screenshot({ path: `${SHOTS}content-board.png`, fullPage: true });

await boss.setViewportSize({ width: 1360, height: 860 });
step("tasks: assign, notify, comment, checklist, approval");
await go(boss, "/tasks");
await fill(boss, "مهمة جديدة", { title: "مونتاج فيديو الافتتاح", assignee_id: "كريم", due_on: today, priority: "عاجلة", checklist: "تجميع اللقطات\nالموسيقى", needs_review: true, details: "دقيقة واحدة بالطول" }, "ضيف المهمة", { ok: "المهمة اتضافت" });
await fill(boss, "مهمة جديدة", { title: "تجديد الدومين", due_on: "2026-01-05" }, "ضيف المهمة", { ok: "المهمة اتضافت" });
const task = await val("select id from tasks where title like 'مونتاج%'");
await go(karim, "/notices"); await karim.getByText("مهمة جديدة من عمر").waitFor(); await go(karim, `/tasks/${task}`);
await fill(karim, "تعديل", { needs_review: false }, "احفظ", { ok: "اتحفظت" }); assert.equal(await val("select needs_review from tasks where id = $1", [task]), true);
await click(karim, "ابدأ فيها"); await toast(karim, "شغالين"); await karim.locator(".tick").first().click(); await karim.locator(".tick [data-on]").waitFor();
await karim.fill("[name=body]", "محتاج اللوجو بخلفية شفافة"); await click(karim, "ابعت"); await karim.getByText("محتاج اللوجو").waitFor(); assert.equal(await karim.inputValue("[name=body]"), "");
await click(karim, "خلصت"); await toast(karim, "راحت للمراجعة"); await karim.screenshot({ path: `${SHOTS}m-task.png`, fullPage: true });
await go(boss, `/tasks/${task}`); await click(boss, "اعتمدها"); await toast(boss, "خلصت"); assert.equal(await val("select status from tasks where id = $1", [task]), "done");
await go(boss, "/tasks"); await boss.screenshot({ path: `${SHOTS}tasks.png`, fullPage: true }); await go(boss, "/tasks?view=list"); await boss.screenshot({ path: `${SHOTS}tasks-list.png`, fullPage: true });

step("someone limited to their own work sees only that");
await db.query("update users set perms = '{}' where username = 'karim'");
const other = await val("select id from tasks where title = 'تجديد الدومين'"); await go(karim, `/tasks/${other}`); await karim.getByText("الصفحة دي مش موجودة").waitFor();
await go(karim, "/tasks"); assert.equal(await karim.getByText("تجديد الدومين").count(), 0); await db.query("update users set perms = '{all_work}' where username = 'karim'");

step("invoices and the book agree to the pound");
await go(boss, "/finance?tab=accounts");
await fill(boss, "تعديل", { opening: 5000 }, "احفظ", { ok: "اتحفظ" });
await go(boss, "/invoices"); await click(boss, /اعمل فواتير/); await toast(boss, "اتعمل 1 فاتورة"); await click(boss, /اعمل فواتير/); await toast(boss, "كل العملاء");
await fill(boss, "فاتورة جديدة", { client_id: "مطعم البلد", item_title: "تصوير منيو", item_qty: 3, item_price: "333.33", discount: "0.99", tax_rate: 14 }, "اعمل الفاتورة", { ok: "الفاتورة اتعملت" }); await boss.waitForURL(/invoices\/\d+/);
assert.equal(await val("select total from invoices order by id desc limit 1"), 1138.86); assert.match(await val("select number from invoices order by id desc limit 1"), /^\d{4}-002$/);
const inv = await val("select id from invoices order by id limit 1"); await go(boss, `/invoices/${inv}`);
await fill(boss, "سجّل دفعة", { amount: 99999, account_id: "الخزنة" }, "سجّل الدفعة", { error: "المتبقي" }); await dlg(boss).locator("[name=amount]").fill("7000"); await click(boss, "سجّل الدفعة", dlg(boss)); await toast(boss, "الدفعة اتسجلت");
assert.equal(await boss.getByRole("button", { name: "الغي الفاتورة" }).count(), 0); await boss.screenshot({ path: `${SHOTS}invoice.png`, fullPage: true });
await go(guest, `/i/${await val("select token from invoices where id = $1", [inv])}`); await guest.getByText("5,000 ج.م").first().waitFor(); await guest.screenshot({ path: `${SHOTS}m-invoice-page.png`, fullPage: true });
await go(boss, "/finance");
await fill(boss, "مصروف", { amount: 1500, category_id: "مواصلات", account_id: "الخزنة", client_id: "مطعم البلد", note: "=أوبر" }, "سجّل", { ok: "الحركة اتسجلت" });
await fill(boss, "دخل", { amount: 3000, category_id: "ميزانية إعلانات من عميل", account_id: "الخزنة", client_id: "مطعم البلد" }, "سجّل", { ok: "الحركة اتسجلت" });
await click(boss, "مصروف"); await dlg(boss).locator("label:has([value=transfer])").click(); await dlg(boss).locator("[name=amount]").fill("2000"); await dlg(boss).locator("[name=to_account_id]").selectOption({ label: "الحساب البنكي" }); await click(boss, "سجّل", dlg(boss)); await toast(boss, "الحركة اتسجلت");
await go(boss, "/finance?tab=bills"); await fill(boss, "مصروف شهري", { name: "إيجار المكتب", category_id: "إيجار", amount: 2500, day: 1 }, "احفظ", { ok: "اتحفظ" });
await fill(boss, "سجّله مدفوع", { account_id: "الخزنة" }, "سجّل الدفع", { ok: "اتسجل مدفوع" }); await boss.getByText("اتدفع").waitFor();

step("salaries: bonus, advance, unpaid leave, pay, undo");
await go(karim, "/me"); await fill(karim, "اطلب إجازة", { kind: "من غير مرتب", from_on: today }, "ابعت الطلب", { ok: "الطلب اتبعت" });
await go(boss, "/payroll?tab=leaves"); await click(boss, "وافق"); await toast(boss, "300 ج.م");
await go(boss, "/payroll"); const pay = card(boss, "كريم");
await fill(boss, "مكافأة أو خصم", { kind: "bonus", amount: 500, reason: "شغل ممتاز" }, "سجّل", { ok: "اتسجل", scope: pay });
await fill(boss, "سلفة", { amount: 1000, account_id: "الخزنة" }, "سجّل السلفة", { ok: "السلفة اتسجلت", scope: pay });
await fill(boss, "اصرف المرتب", { account_id: "الخزنة" }, "اصرف المرتب", { ok: "8,200", scope: pay }); await boss.screenshot({ path: `${SHOTS}payroll.png`, fullPage: true });
const cash = () => val("select 5000 + coalesce(sum(case when kind = 'in' then amount else -amount end), 0) from entries where void_at is null and account_id = 1"); assert.equal(await cash(), 5000 + 7000 - 1500 + 3000 - 2000 - 2500 - 1000 - 8200);
await click(boss, "الغي الصرف", pay); await click(boss, "أيوه، كمّل", dlg(boss)); await toast(boss, "الصرف اتلغى"); assert.equal(await cash(), 8000);
await fill(boss, "اصرف المرتب", { account_id: "الخزنة" }, "اصرف المرتب", { ok: "8,200", scope: pay });
await go(karim, "/me"); await karim.getByText("8,200 ج.م").waitFor(); await karim.screenshot({ path: `${SHOTS}m-me.png`, fullPage: true });
await go(boss, "/finance"); await boss.getByText("1,200- ج.م").or(boss.locator(".stat", { hasText: "صافي الشهر" })).first().waitFor();
const net = (await boss.locator(".stat", { hasText: "صافي الشهر" }).locator("b").textContent()); assert.match(net, /-6,200/); // 7000 - 1500 - 2500 - 1000 - 8200; the client's ad money is not income
await fill(boss, "الغي", { reason: "اتسجلت غلط" }, "الغي الحركة", { error: "الغي الصرف من صفحة المرتبات" }); await click(boss, "اقفل", dlg(boss)); await boss.screenshot({ path: `${SHOTS}finance.png`, fullPage: true });
await fill(boss, "الغي", { reason: "اتسجلت غلط" }, "الغي الحركة", { ok: "الحركة اتلغت", scope: boss.locator("tr", { hasText: "مواصلات" }) });
const csv = await (await boss.request.get(`${BASE}/api/export?month=${today.slice(0, 7)}`)).text(); assert.match(csv, /"'=أوبر"/); assert.match(csv, /ملغية: اتسجلت غلط/);
const backup = await (await boss.request.get(`${BASE}/api/backup`)).text(); assert.ok(!/password_hash|share_token|"sessions"/.test(backup)); assert.equal(JSON.parse(backup).content.length, 10);

step("sales to client, and ads");
await go(boss, "/sales"); await fill(boss, "عميل محتمل", { name: "د. سارة", business: "عيادة سارة", phone: "01555555555", value: 9000, source: "إعلان" }, "ضيفه", { ok: "اتحفظ" });
await boss.locator(".card").dragTo(boss.locator(".board > section").nth(3)); await toast(boss, "عرض سعر"); await boss.screenshot({ path: `${SHOTS}sales.png`, fullPage: true });
await boss.locator(".card > a").click(); await click(boss, "اتعاقدنا، حوّله لعميل"); await boss.waitForURL(/clients\/\d+/); assert.equal(await val("select monthly_fee from clients where name = 'عيادة سارة'"), 9000);
await go(boss, "/ads"); await fill(boss, "حملة جديدة", { name: "رسائل الافتتاح", client_id: "مطعم البلد", budget: 3000 }, "ضيف الحملة", { ok: "اتحفظت" });
await fill(boss, "سجّل أرقام", { spend: 600, results: 40, reach: 12000 }, "احفظ الأرقام", { ok: "الأرقام اتسجلت" }); await boss.getByText("15 ج.م").waitFor(); await boss.getByText("2,400 ج.م").waitFor(); await boss.screenshot({ path: `${SHOTS}ads.png`, fullPage: true });

await go(boss, "/reports"); const bars = await boss.locator(".bars button").evaluateAll((all) => all.map((b) => [...b.querySelectorAll("i")].map((i) => i.offsetHeight))); assert.deepEqual(bars.slice(0, 5), Array(5).fill([0, 0]), "empty months draw nothing"); assert.ok(bars[5][0] > 0 && bars[5][1] > bars[5][0]);
await boss.locator(".bars button").last().hover(); await boss.locator(".tip").waitFor(); await boss.screenshot({ path: `${SHOTS}report.png` });
const stat = async (label) => (await boss.locator(".stat", { hasText: label }).first().innerText()).replace(/[\u2066\u2069]/g, "");
assert.match(await stat("الدخل"), /7,000/); assert.match(await stat("المصروفات"), /11,700/); assert.match(await stat("صافي الربح"), /-4,700/);
await boss.locator(".notes").getByText("المصروفات أعلى من الدخل بـ").waitFor();
await go(boss, "/reports?tab=clients"); assert.match(await boss.locator("tr", { hasText: "مطعم البلد" }).innerText(), /7,000[\s\S]*1 من 10/);
await go(boss, "/reports?tab=work"); assert.match(await stat("محتوى اتنشر"), /\n1(\n|$)/); await go(boss, "/reports?tab=ads"); assert.match(await stat("صرف الإعلانات"), /600/); await boss.getByText("15 ج.م").first().waitFor();
await go(boss, "/reports?tab=sales&span=12"); assert.match(await stat("نسبة التعاقد"), /100%/);
step("search");
await boss.keyboard.press("Control+k"); await dlg(boss).locator("input").fill("كبدة"); await dlg(boss).getByText("سر الكبدة").waitFor(); await boss.keyboard.press("Enter"); await boss.waitForURL(new RegExp(`/content/${reel}$`));

step("every page opens on a computer and a phone, with nothing off the edge");
const phone = await person(true); await go(phone, "/login"); await phone.fill("[name=username]", "MARS"); await phone.fill("[name=password]", "mars-pass-1"); await click(phone, "ادخل"); await phone.getByRole("heading", { name: "أهلًا عمر" }).waitFor();
const pages = Object.entries({ rmoney: "/reports?tab=money&span=12", rclients: "/reports?tab=clients", rwork: "/reports?tab=work&span=3", rads: "/reports?tab=ads", rsales: "/reports?tab=sales&span=6", home: "/", tasks: "/tasks", taskslist: "/tasks?view=list", content: "/content", contentboard: "/content?view=board", nextmonth: "/content?month=2027-02", shoots: "/shoots?tab=old", clients: "/clients", client: `/clients/${client}`, clientcontract: `/clients/${client}?tab=contract`, clientcontent: `/clients/${client}?tab=content`, clienttasks: `/clients/${client}?tab=tasks`, clientmoney: `/clients/${client}?tab=money`, ads: "/ads", sales: "/sales", lead: "/sales/1", finance: "/finance", bills: "/finance?tab=bills", accounts: "/finance?tab=accounts", invoices: "/invoices", invoice: `/invoices/${inv}`, payroll: "/payroll", leaves: "/payroll?tab=leaves", reports: "/reports", team: "/team", services: "/services", settings: "/settings", log: "/settings?tab=log", me: "/me", notices: "/notices" });
// Each person walks half the pages in two tabs at a time.
await Promise.all([[boss, "d"], [phone, "m"]].flatMap(([own, kind]) => [0, 1].map(async (half) => {
  const p = half ? await own.context().newPage() : own; p.on("pageerror", (e) => problems.push(`${p.url()}: ${e.message}`));
  for (const [name, path] of pages.filter((_, i) => i % 2 === half)) {
    await go(p, path); assert.equal(await p.locator("h1").count(), 1, `${kind} ${path}`);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(over <= 0, `${kind} ${path} is ${over}px too wide`);
    await p.screenshot({ path: `${SHOTS}${kind}-${name}.png`, fullPage: true });
  }
  if (half) await p.close();
})));
await phone.getByRole("button", { name: "المزيد" }).click(); await phone.waitForTimeout(200); await phone.screenshot({ path: `${SHOTS}m-menu.png` }); await phone.locator(".drawer a", { hasText: "المرتبات" }).click(); await phone.waitForURL(/payroll/); assert.equal(await dlg(phone).count(), 0);

step("a stopped account is out at once");
await go(boss, "/team"); await click(boss, "وقف الحساب", card(boss, "كريم")); await click(boss, "أيوه، كمّل", dlg(boss)); await toast(boss, "الحساب وقف"); await go(karim, "/"); assert.match(karim.url(), /login/);
await go(boss, "/"); await click(boss, "خروج"); await boss.waitForURL(/login/);
await browser.close(); await db.end();
assert.deepEqual(problems, []);
console.log("ALL PASSED");
