// Walks the whole journey in a browser. Needs a running server in demo mode and DATABASE_URL for the same database.
// Usage: BASE_URL=http://localhost:3000 SHOTS=/some/folder npm run test:e2e
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const base = process.env.BASE_URL ?? "http://localhost:3000";
const stamp = Date.now(), password = "correct-horse-battery";
const emails = { admin: `admin-${stamp}@test.example`, client: `client-${stamp}@test.example` };
const browser = await chromium.launch();
const problems = [];

async function person(name, email) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2, locale: "ar-EG" });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  page.on("console", (m) => m.type() === "error" && !m.text().includes("404") && problems.push(`${page.url()}: ${m.text()}`));
  page.on("pageerror", (e) => problems.push(`${page.url()}: ${e}`));
  page.on("dialog", (d) => d.accept());
  await page.goto(`${base}/signup`);
  await page.getByLabel("اسمك").fill(name);
  await page.getByLabel("الإيميل").fill(email);
  await page.getByLabel("كلمة المرور").fill(password);
  await page.getByRole("button", { name: "اعمل حساب" }).click();
  await page.waitForURL("**/app/interview");
  return page;
}
async function shot(page, name) {
  if (!process.env.SHOTS) return;
  await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
}
/** Every page has to fit a phone without sideways scrolling. */
async function phone(page, path, name) {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto(base + path);
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (extra > 0) problems.push(`${path}: ${extra}px wider than a phone`);
  if (name) await shot(page, name);
  await page.setViewportSize({ width: 1280, height: 860 });
}
const press = (scope, name) => scope.getByRole("button", { name, exact: true }).first().click();

try {
  const visitor = await browser.newPage();
  await visitor.goto(`${base}/studio`);
  assert.match(visitor.url(), /\/login$/);
  await visitor.close();

  const [admin, client] = [await person("مدير تجربة", emails.admin), await person("عميل تجربة", emails.client)];
  assert.equal((await client.goto(`${base}/studio`)).status(), 404, "clients can't open the studio");
  execFileSync("node", ["scripts/make-admin.mjs", emails.admin]);


  // The company site: every page opens and fits a phone, and an enquiry reaches the studio
  const guest = await browser.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  guest.on("console", (m) => m.type() === "error" && !m.text().includes("404") && problems.push(`${guest.url()}: ${m.text()}`)); guest.on("pageerror", (e) => problems.push(`${guest.url()}: ${e}`));
  const whole = async (name) => process.env.SHOTS && guest.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true, scale: "css" });
  for (const [path, name] of [["/", "home"], ["/services", "services"], ["/services/systems", "service"], ["/services/filming", "service-film"], ["/work", "work"], ["/ai", "ai"], ["/about", "about"], ["/founder", "founder"], ["/contact", "contact"]]) {
    await guest.setViewportSize({ width: 1280, height: 860 });
    assert.equal((await guest.goto(base + path)).status(), 200, path);
    assert.equal(await guest.locator("h1").count(), 1, `${path} has one main heading`);
    await guest.evaluate(async () => { document.querySelectorAll("img").forEach((i) => { i.loading = "eager"; }); await Promise.all([...document.images].map((i) => i.complete || new Promise((r) => { i.onload = i.onerror = r; }))); });
    assert.deepEqual(await guest.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src)), [], `${path} pictures load`);
    await whole(`site-${name}`);
    await guest.setViewportSize({ width: 768, height: 900 });
    if (await guest.evaluate(() => document.documentElement.scrollWidth - innerWidth) > 0) problems.push(`${path}: wider than a tablet`);
    await phone(guest, path);
    // Text cut off inside a section that hides its overflow doesn't widen the page, so it is looked for on its own
    const cut = await guest.evaluate(() => [...document.querySelectorAll("main :is(h1, h2, h3, p, dd, li > a)")].filter((e) => !e.closest("[aria-hidden=true]") && e.getClientRects().length && (e.getBoundingClientRect().left < -1 || e.getBoundingClientRect().right > innerWidth + 1)).map((e) => e.textContent.slice(0, 40)));
    if (cut.length) problems.push(`${path}: cut off on a phone: ${cut.join(" | ")}`);
    await guest.setViewportSize({ width: 375, height: 780 }); await whole(`site-${name}-phone`);
  }
  // With motion on, everything has arrived by the end of the page
  const mover = await browser.newPage({ viewport: { width: 1280, height: 860 } }); mover.on("pageerror", (e) => problems.push(`motion: ${e}`)); await mover.goto(base);
  await mover.waitForFunction(() => document.querySelectorAll("[data-wait]").length > 5);
  for (let i = 0; i < 60 && await mover.evaluate(() => scrollY + innerHeight < document.documentElement.scrollHeight - 2); i++) { await mover.evaluate(() => scrollBy(0, 600)); await mover.waitForTimeout(120); }
  await mover.waitForFunction(() => !document.querySelector("[data-wait]")); await mover.waitForTimeout(1500);
  assert.deepEqual(await mover.locator("[data-count]").allTextContents(), ["18", "13", "8", "4"]);
  await mover.locator(".foot").getByRole("link", { name: "عن الشركة" }).click(); await mover.waitForURL("**/about"); await mover.waitForFunction(() => scrollY < 5); await mover.close();
  await guest.goto(base); await guest.getByRole("button", { name: "القائمة" }).click(); await shot(guest, "site-menu");
  await guest.getByRole("navigation", { name: "الموقع" }).getByRole("link", { name: "الخدمات" }).click(); await guest.waitForURL("**/services");
  await guest.setViewportSize({ width: 1280, height: 860 });
  await guest.goto(base); await guest.getByRole("button", { name: "نمو سريع يفوق القدرة على المتابعة" }).click();
  await guest.locator(".advice").getByRole("link", { name: "أنظمة الإدارة" }).click(); await guest.waitForURL("**/services/systems");
  await guest.getByRole("link", { name: "اطلب هذه الخدمة" }).click(); await guest.waitForURL("**/contact?need=systems");
  assert.equal(await guest.getByLabel("الخدمة المطلوبة").inputValue(), "systems");
  await guest.getByLabel("الاسم", { exact: true }).fill(`زائر ${stamp}`); await guest.getByLabel("رقم الهاتف").fill("12"); await press(guest, "إرسال الطلب");
  await guest.getByText("رقم الهاتف غير صحيح.").waitFor(); assert.equal(await guest.getByLabel("الاسم", { exact: true }).inputValue(), `زائر ${stamp}`);
  await guest.getByLabel("رقم الهاتف").fill(`010${String(stamp).slice(-8)}`); await press(guest, "إرسال الطلب"); await guest.getByText("وصلنا طلبك").waitFor(); await shot(guest, "site-thanks");
  assert.equal((await guest.goto(`${base}/services/nothing`)).status(), 404);
  await admin.goto(`${base}/studio`); await admin.getByRole("link", { name: /من الموقع/ }).click(); await admin.waitForURL("**/studio/site");
  await admin.locator("summary", { hasText: `زائر ${stamp}` }).click(); await shot(admin, "site-studio"); await press(admin.locator("details[open]"), "اتكلمنا"); await admin.locator("summary", { hasText: `زائر ${stamp}` }).getByText("اتكلمنا").waitFor();
  if (process.env.PHOTO) {
    await admin.getByLabel("صورة الشغل").setInputFiles(process.env.PHOTO); await admin.getByLabel("عنوان الشغل").fill(`شغل ${stamp}`); await admin.locator("select[name=service]").selectOption("filming"); await press(admin, "ضيف للموقع"); await admin.getByText("ظهرت على الموقع.").waitFor();
    await guest.goto(`${base}/services/filming`); await guest.getByRole("heading", { name: `شغل ${stamp}` }).waitFor(); assert.ok(await guest.locator(".works img").first().evaluate((i) => i.decode().then(() => i.naturalWidth > 0)));
    await admin.reload(); await admin.locator(".photos li", { hasText: `شغل ${stamp}` }).getByRole("button").click(); await admin.locator(".photos li", { hasText: `شغل ${stamp}` }).waitFor({ state: "detached" });
  }
  await admin.getByLabel("رقم واتساب").fill("01000000001"); await press(admin, "احفظ بيانات التواصل"); await admin.getByText("اتحفظ.").waitFor();
  await guest.goto(base); assert.match(await guest.locator(".float").getAttribute("href"), /wa\.me\/201000000001/);
  await admin.getByLabel("رقم واتساب").fill(""); await press(admin, "احفظ بيانات التواصل"); await guest.waitForTimeout(800); await guest.reload(); assert.equal(await guest.locator(".float").count(), 0);
  await phone(admin, "/studio/site"); await guest.close();
  await client.goto(`${base}/app/interview`);
  const answers = ["كافيه زحل", "كافيه ومحمصة بن", "من 2019، وعندنا محمصة", "فرع واحد في المعادي، وبنوصل للقاهرة",
    "قهوة مختصة وفطار وبن بالكيلو", "الفلات وايت، وأعلى ربح البن بالكيلو", "من 80 لـ 200 جنيه", "250 جنيه", "نبدل أي طلب ما عجبش صاحبه",
    "شباب من 22 لـ 35 بيشتغلوا من برا البيت", "الصبح وأيام الامتحانات، والصيف أضعف", "بيسألوا على السعر والزحمة", "بنحمص البن عندنا كل يوم",
    "الفرع وواتساب، والفرع أكتر", "400 طلب في الشهر", "60 زائر في اليوم، و7 من 10 بيشتروا", "كاش وفيزا، والتوصيل في نفس اليوم", "الباريستا بيرد بعد ساعة تقريبا",
    "كافيه أ وكافيه ب", "هم أقرب للمترو وإحنا قهوتنا أحسن", "إنستجرام 3 آلاف متابع", "بوستات من غير خطة", "لا", "هادي وخفيف الدم", "المكان متاح الصبح",
    "نملى الصبح في وسط الأسبوع", "10 آلاف جنيه", "600 طلب", "منيو صيفي", "من غير تصوير زباين"];
  // Answering by voice, with the browser's speech-to-text played by the test
  assert.match((await client.goto(`${base}/app/interview`)).headers()["permissions-policy"], /microphone=\(self\)/);
  const box = client.getByLabel("رسالتك"), mic = client.getByRole("button", { name: "اتكلم بدل الكتابة" }), off = client.getByRole("button", { name: "وقّف التسجيل" });
  const says = (text) => client.waitForFunction((t) => document.querySelector(".chat textarea").value === t, text, { timeout: 3000 });
  await client.evaluate(() => { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; }); await mic.click(); await client.getByText(/مش بيحوّل الكلام لكتابة/).waitFor();
  await client.evaluate(() => { window.webkitSpeechRecognition = class { start() { window.mic = this; this.live = true; window.starts = (window.starts ?? 0) + 1; } stop() {} abort() { this.live = false; } }; window.hear = (...said) => window.mic.onresult?.({ results: said.map((transcript) => [{ transcript }]) }); });
  await box.fill("اسمه"); await mic.click(); await off.waitFor(); assert.equal(await client.evaluate(() => mic.lang), "ar-EG");
  await client.evaluate(() => hear("كافيه")); await client.evaluate(() => hear("كافيه زحل ")); await says("اسمه كافيه زحل"); // a longer guess replaces the shorter one
  await client.evaluate(() => { mic.onend(); hear("في المعادي"); }); await says("اسمه كافيه زحل في المعادي"); // it carries on after a pause
  assert.equal(await client.evaluate(() => starts), 2);
  await shot(client, "voice"); await client.setViewportSize({ width: 375, height: 780 }); await shot(client, "voice-phone"); await client.setViewportSize({ width: 1280, height: 860 });
  await box.fill("كافيه"); await mic.waitFor(); assert.equal(await client.evaluate(() => { hear("متأخر"); return mic.live; }), false); await client.waitForTimeout(300); await says("كافيه"); // typing takes over from the voice
  await mic.click(); await client.evaluate(() => mic.onerror({ error: "not-allowed" })); await client.getByText(/المايك مقفول/).waitFor(); await mic.waitFor();
  await mic.click(); await client.evaluate(() => mic.onend()); await mic.waitFor(); await box.fill("");
  for (const [i, a] of answers.entries()) {
    if (i) await box.fill(a); else { await mic.click(); await client.evaluate((t) => hear(t), a); }
    await press(client, "ابعت");
    if (!i) assert.equal(await client.evaluate(() => mic.live), false, "sending closes the microphone");
    await client.locator(".them:not(.typing)").nth(i + 1).waitFor();
    if (i === 6) { await shot(client, "03-interview"); }
  }
  await press(client, "اعتمد الملف");
  await client.getByRole("heading", { name: "ملف نشاطك", level: 1 }).waitFor();

  // Packages and payment
  await admin.goto(`${base}/studio/packages`);
  await admin.getByLabel("الاسم").fill("باقة التجربة"); await admin.getByLabel("السعر", { exact: true }).fill("1000");
  await press(admin, "ضيف الباقة");
  await admin.locator(".channels", { hasText: "باقة التجربة" }).waitFor();
  await admin.getByLabel("بيظهر للعميل مع الباقات").fill("تعليمات دفع تجريبية."); await press(admin, "احفظ");
  await admin.getByText("اتحفظ.").waitFor(); await phone(admin, "/studio/packages");

  await client.getByRole("link", { name: "اختار الباقة" }).click();
  await client.getByText("تعليمات دفع تجريبية.").waitFor(); await shot(client, "04-subscribe"); await phone(client, "/app/subscribe");
  await client.getByLabel("رقم موبايلك").fill("01000000000"); await client.getByLabel(/^رقم العملية/).fill("TEST-1");
  await press(client, "حوّلت المبلغ");
  await client.getByText("بنأكد الدفع").waitFor();
  await admin.goto(`${base}/studio`);
  await admin.getByRole("link", { name: /دفع باقة/ }).first().click();
  await press(admin, "الفلوس وصلت");
  await admin.locator(".title .tag", { hasText: "مشترك" }).waitFor();

  // The plan reaches the client by itself, and a change comes back without the team
  await client.getByRole("link", { name: "افتح خطتك" }).click();
  await client.locator(".tag", { hasText: "مستني رأيك" }).waitFor();
  await client.goto(`${base}/app`); await shot(client, "05-client-home"); await phone(client, "/app", "05-client-home-phone");
  await client.goto(`${base}/app/chat`);
  await client.getByLabel("رسالتك").fill("عدل الخطة وركز على الفطار"); await press(client, "ابعت");
  await client.locator(".them:not(.typing)").nth(1).waitFor(); await shot(client, "06-chat"); await phone(client, "/app/chat");
  await admin.getByRole("link", { name: "الخطة", exact: true }).click();
  await admin.getByRole("heading", { name: "النسخة 2" }).waitFor();
  await client.goto(`${base}/app/plan`); await shot(client, "07-plan");
  assert.ok(await client.locator(".slide").count() > 25, "the plan is a full deck");
  if (process.env.SHOTS) {
    for (const [i, slide] of (await client.locator(".slide").all()).entries()) await slide.screenshot({ path: `${process.env.SHOTS}/deck-${String(i + 1).padStart(2, "0")}.png` });
    await client.pdf({ path: `${process.env.SHOTS}/deck.pdf`, preferCSSPageSize: true, printBackground: true });
  }
  await phone(client, "/app/plan", "07-plan-phone"); if (process.env.SHOTS) { await client.setViewportSize({ width: 375, height: 780 }); await client.locator(".deck").screenshot({ path: `${process.env.SHOTS}/deck-phone.png`, scale: "css" }); await client.setViewportSize({ width: 1280, height: 860 }); }
  await press(client, "اعتمد الخطة");
  await client.locator(".tag", { hasText: "معتمد" }).waitFor();

  await client.goto(`${base}/app/content`);
  await client.locator(".wall li").nth(7).waitFor();
  // The client's own look, then the designs drawn with it
  await client.goto(`${base}/app/brand`);
  await client.getByLabel(/^ملف اللوجو/).setInputFiles("public/mars-dark.png"); await press(client, "ارفع اللوجو");
  await client.locator(".logo-plate img").waitFor();
  await client.getByLabel("الأساسي").fill("#0b5d3b"); await client.getByLabel("المساعد").fill("#f2c14e"); await press(client, "احفظ الألوان");
  await client.getByText("اتحفظ.").waitFor();
  await client.getByLabel("الصورة", { exact: true }).setInputFiles(process.env.PHOTO ?? "public/mars-light.png"); await client.getByLabel("فيها إيه؟").fill("المكان من جوه"); await press(client, "ارفع الصورة");
  await client.locator(".photos li").waitFor(); await shot(client, "07-brand"); await phone(client, "/app/brand");
  // Posts: a wall of designs, reviewed one at a time
  await client.goto(`${base}/app/content`);
  await client.locator(".wall li").nth(7).waitFor(); await shot(client, "07-posts"); await phone(client, "/app/content", "07-posts-phone"); await client.goto(`${base}/app/content`);
  await client.getByRole("link", { name: "ابدأ المراجعة" }).click();
  await client.getByText("غيّر شكل التصميم").click(); await client.getByLabel("مجلة").check({ force: true }); await client.getByLabel("صورة التصميم").selectOption({ label: "المكان من جوه" }); await client.waitForTimeout(600); await shot(client, "07-looks"); await press(client, "احفظ الشكل");
  await client.getByText("التصميم اتغير.").waitFor();
  const [file] = await Promise.all([client.waitForEvent("download"), client.getByRole("button", { name: /^نزّل/ }).click()]);
  if (process.env.LANG?.includes("UTF-8")) assert.match(file.suggestedFilename(), /\.png$/);
  await shot(client, "07-post"); await phone(client, new URL(client.url()).pathname, "07-post-phone");
  await client.getByText("محتاج تعديل", { exact: true }).click();
  await client.getByLabel("إيه اللي تحب يتغير؟").fill("خليها أقصر"); await press(client.locator(".answer details"), "ابعت");
  await client.getByText("تعديل تجريبي: خليها أقصر").waitFor();
  await press(client, "اعتمد"); await client.locator(".title .tag", { hasText: "معتمد" }).waitFor();
  await client.goto(`${base}/app/content`); await press(client, "اعتمد الكل");
  await client.locator(".wall .tag", { hasText: "معتمد" }).nth(7).waitFor();

  // Scripts: read, swap the hook, edit by hand, bring the old one back, ask for a stronger one
  await client.goto(`${base}/app/scripts`);
  await client.locator(".lines-list li").nth(7).waitFor(); await shot(client, "08-scripts"); await phone(client, "/app/scripts", "08-scripts-phone"); await client.goto(`${base}/app/scripts`);
  await client.locator(".circles a").first().click(); await client.getByText(/بنعرض سكريبتات دايرة/).waitFor();
  assert.ok(await client.locator(".lines-list li").count() < 8, "a circle shows its own scripts only");
  await client.goto(`${base}/app/scripts`); await client.getByRole("link", { name: "ابدأ المراجعة" }).click();
  await client.locator(".script .cta").waitFor(); await shot(client, "08-script"); await phone(client, new URL(client.url()).pathname, "08-script-phone");
  const old = await client.locator(".hook .line").textContent(), other = await client.locator(".others span").first().textContent();
  await client.locator(".others").getByRole("button").first().click();
  await client.locator(".hook .line", { hasText: other }).waitFor();
  await press(client, "اعتمد"); await client.locator(".title .tag", { hasText: "معتمد" }).waitFor();
  await client.getByText("عدّل السكريبت بإيدك").click();
  await client.locator('.tools [name="hook"]').fill("هوك مكتوب بإيد العميل"); await press(client, "احفظ السكريبت");
  await client.locator(".hook .line", { hasText: "هوك مكتوب بإيد العميل" }).waitFor();
  await client.getByText(/النسخ القديمة \(2\)/).click(); await client.locator(".versions li", { hasText: old }).getByRole("button").click();
  await client.locator(".hook .line", { hasText: old }).waitFor();
  await press(client, "وضع التصوير"); await client.locator("dialog[open]").waitFor(); await shot(client, "08-film"); await press(client, "اقفل");
  await client.getByText("اطلب نسخة أقوى").click(); await press(client, "اكتب نسخة جديدة");
  await client.locator(".script .aim", { hasText: "تعديل تجريبي" }).waitFor();
  await client.goto(`${base}/app/scripts`); await press(client, "اعتمد الكل");
  await client.locator(".lines-list .tag", { hasText: "معتمد" }).nth(7).waitFor();
  await client.goto(`${base}/app`); await shot(client, "09-home");

  await client.goto(`${base}/app/scripts`); await client.getByRole("link", { name: "احجز تصوير" }).click();
  await client.locator(".packages label").nth(1).click(); await client.getByLabel(/^رقم العملية/).fill("SHOOT-1");
  await shot(client, "09-book"); await phone(client, "/app/scripts/book", "09-book-phone"); await client.goto(`${base}/app/scripts/book`);
  await client.locator(".packages label").nth(0).click(); await client.getByLabel(/^رقم العملية/).fill("SHOOT-1"); await press(client, "حوّلت المبلغ");
  await client.getByText("بنأكد الدفع").waitFor();
  await admin.goto(`${base}/studio`); await admin.getByRole("link", { name: /حجز تصوير/ }).first().click(); await press(admin, "فلوس التصوير وصلت");
  await admin.getByText("محتاجين جلسة تصوير").waitFor();

  await admin.goto(`${base}/studio`); await admin.getByRole("link", { name: /جلسة تصوير مطلوبة/ }).first().waitFor(); await shot(admin, "08-studio");
  await phone(admin, "/studio"); await admin.goto(`${base}/studio`);
  await admin.getByRole("link", { name: /جلسة تصوير مطلوبة/ }).first().click();
  await admin.getByRole("link", { name: "التصوير", exact: true }).click();
  await admin.getByLabel("الميعاد، بتوقيت القاهرة").fill(`${new Date().getUTCFullYear() + 1}-03-01T11:00`);
  await press(admin, "اقترح الميعاد على العميل");
  await admin.locator(".shoot").waitFor();
  await phone(admin, new URL(admin.url()).pathname + "?tab=overview");
  await client.goto(`${base}/app/scripts`); await shot(client, "10-shoot");
  await press(client, "أكّد الميعاد");
  await client.locator(".tag", { hasText: "متأكد" }).waitFor();

  await client.goto(`${base}/app/accounts`);
  await client.getByLabel("لينك الصفحة").fill("javascript:alert(1)");
  await press(client, "ضيف");
  await client.getByText("اللينك مش صحيح.").waitFor();
  await client.getByLabel("لينك الصفحة").fill("instagram.com/zohal");
  await press(client, "ضيف");
  await client.getByText("https://instagram.com/zohal").waitFor();
  await phone(client, "/app/accounts"); await phone(client, "/app/interview"); await phone(client, "/app/plan");

  await admin.goto(`${base}/studio/settings`);
  await admin.getByLabel(/أسئلتك للعميل/).fill("أول شهر تعريف وثقة.");
  await press(admin, "احفظ");
  await admin.getByText("اتحفظ.").waitFor();
  await admin.getByLabel("المفتاح", { exact: true }).fill("sk-ant-not-a-real-key");
  await press(admin, "وصّل المفتاح");
  await admin.getByText("مفتاح الذكاء الاصطناعي مش صحيح.").waitFor();
  await phone(admin, "/studio/settings");
  await admin.goto(`${base}/studio/library`); await admin.locator(".wall li").nth(12).waitFor(); await admin.waitForTimeout(800); await shot(admin, "library"); await phone(admin, "/studio/library"); await admin.goto(`${base}/studio/library`);
  await admin.getByLabel("الاسم").fill("قالب أسئلة"); await admin.getByLabel(/^اللينك/).fill("canva.com/x");
  await press(admin, "ضيف");
  await admin.getByRole("link", { name: "قالب أسئلة" }).first().waitFor();

  // The team: each person signs in to their own work, and everything else is closed even to a copied request
  await admin.goto(`${base}/studio`); const dossier = await admin.locator(".clients a", { hasText: "عميل تجربة" }).first().getAttribute("href");
  await admin.goto(`${base}/studio/team`); let order;
  admin.on("request", (r) => { if (r.headers()["next-action"] && r.url().endsWith("/studio/team")) order ??= r; });
  const staff = {};
  for (const [job, label] of [["designer", "مصمم"], ["writer", "كاتب محتوى"], ["sales", "مبيعات"]]) {
    const email = `${job}-${stamp}@test.example`, form = admin.locator("form", { has: admin.getByRole("button", { name: "ضيفه للفريق" }) });
    await admin.reload(); await form.getByLabel("الاسم").fill(`${label} تجربة`); await form.getByLabel("الإيميل").fill(email); await form.locator(`input[value=${job}]`).check();
    await press(form, "ضيفه للفريق"); const said = await form.getByText(/كلمة المرور المؤقتة: /).textContent();
    if (job === "designer") await shot(admin, "team");
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2, locale: "ar-EG" })).newPage();
    page.setDefaultTimeout(15_000); page.on("pageerror", (e) => problems.push(`${job}: ${e}`)); page.on("dialog", (d) => d.accept());
    await page.goto(`${base}/login`); await page.getByLabel("الإيميل").fill(email); await page.getByLabel("كلمة المرور").fill(said.match(/المؤقتة: (\w+)/)[1]); await press(page, "دخول");
    await page.waitForURL("**/studio"); staff[job] = page;
  }
  const opens = { designer: ["/studio/library"], writer: [], sales: ["/studio/site"] };
  const tabs = { designer: ["المحتوى", "الهوية والصور"], writer: ["الملف والاشتراك", "الخطة", "المحتوى"], sales: ["الملف والاشتراك", "التصوير"] };
  for (const [job, page] of Object.entries(staff)) {
    for (const path of ["/studio/team", "/studio/settings", "/studio/packages", "/studio/library", "/studio/site"]) assert.equal((await page.goto(base + path)).status(), opens[job].includes(path) ? 200 : 404, `${job} ${path}`);
    await page.goto(base + dossier); assert.deepEqual(await page.locator("nav.tabs a").allTextContents(), tabs[job]);
    // Asking for a closed tab by its address gives an open one
    for (const tab of ["overview", "plan", "content", "brand", "shoots"]) { await page.goto(`${base}${dossier}?tab=${tab}`); assert.ok(tabs[job].includes(await page.locator("nav.tabs a[aria-current=page]").textContent())); assert.equal(await page.getByRole("button", { name: /احفظ الاشتراك|كلمة مرور مؤقتة|الفلوس وصلت/ }).count(), 0); await shot(page, `team-${job}-${tab}`); await phone(page, `${dossier}?tab=${tab}`); }
    await page.goto(`${base}/studio`); await shot(page, `team-${job}`); await phone(page, "/studio/account");
    const { cookie, "content-length": _, ...headers } = await order.allHeaders(); for (const k of Object.keys(headers)) if (k.startsWith(":")) delete headers[k];
    const body = order.postData().replace(`designer-${stamp}@`, `sneak-${job}-${stamp}@`);
    await page.context().request.post(`${base}/studio/team`, { headers, data: body });
  }
  await admin.goto(`${base}/studio/team`); assert.equal(await admin.getByText(/sneak-/).count(), 0, "a copied owner request does nothing for staff"); await phone(admin, "/studio/team", "team-phone");
  // The same copied request does work for the owner, so the check above means something
  { const { cookie, "content-length": _, ...headers } = await order.allHeaders(); for (const k of Object.keys(headers)) if (k.startsWith(":")) delete headers[k];
    await admin.context().request.post(`${base}/studio/team`, { headers, data: order.postData().replace(`designer-${stamp}@`, `control-${stamp}@`) }); await admin.reload(); await admin.getByText(`control-${stamp}@test.example`).first().waitFor(); }
  const row = (job) => admin.locator("details", { hasText: `${job}-${stamp}@` });
  await row("sales").locator("summary").click(); await row("sales").locator("input[value=designer]").check(); await press(row("sales"), "احفظ الصلاحيات"); await row("sales").locator("summary", { hasText: "مصمم ومبيعات" }).or(row("sales").locator("summary", { hasText: "مبيعات ومصمم" })).waitFor();
  assert.equal((await staff.sales.goto(`${base}/studio/library`)).status(), 200, "a new job works at once");
  await row("designer").locator("summary").click(); await press(row("designer"), "شيله من الفريق"); await row("designer").waitFor({ state: "detached" });
  await staff.designer.goto(`${base}/studio`); assert.match(staff.designer.url(), /\/login$/, "a removed person is out");

  // A locked-out client gets a temporary password that works, and the old session stops.
  await admin.goto(`${base}/studio`); await admin.locator(".clients a").first().click();
  await press(admin, "اعمل كلمة مرور مؤقتة");
  const temporary = (await admin.getByText(/كلمة المرور المؤقتة: /).textContent()).match(/: (\w+)/)[1];
  await client.goto(`${base}/app`);
  assert.match(client.url(), /\/login$/);
  await shot(client, "11-login");
  await client.waitForTimeout(10_500); // three sign-ins in ten seconds is the limit, and the team above used them
  await client.getByLabel("الإيميل").fill(emails.client); await client.getByLabel("كلمة المرور").fill(temporary);
  await press(client, "دخول");
  await client.getByRole("heading", { name: "أهلا عميل تجربة" }).waitFor();

  assert.deepEqual(problems, []);
  console.log("journey passed", process.env.SHOTS ? JSON.stringify([emails, password]) : "");
} finally { await browser.close(); }
