// Clients, services, tasks, content, shoots, ads, sales, projects.
import { S, sb, $, h, put, can, run, all, save, remove, form, act, refresh, toast, table, tag, opts, link, date, clock, stamp, today, thisMonth, addDays, addMonths, monthStart, monthEnd, monthName, money, n, sum, who, clientName, serviceName, teamOpts, clientOpts, serviceOpts, loadRefs, closeDlg } from "./core.js";
import { contractForm, invoiceRows } from "./money.js";

export const TASK = ["جديدة", "جاري التنفيذ", "مراجعة", "تعديلات", "مكتملة"];
export const CONTENT = ["فكرة", "كتابة", "تصوير", "تصميم/مونتاج", "مراجعة", "جاهز للنشر", "تم النشر"];
const PRIORITY = ["منخفضة", "متوسطة", "عالية", "عاجلة"];
const KINDS = ["بوست", "كاروسيل", "ستوري", "ريل", "فيديو", "مقال", "أخرى"];
const PLATFORMS = ["فيسبوك", "إنستجرام", "تيك توك", "يوتيوب", "سناب شات", "لينكدإن", "X"];
const CLIENT = ["محتمل", "نشط", "متوقف", "منتهي"];
const LEAD = ["جديد", "تم التواصل", "عرض سعر", "تفاوض", "تم التعاقد", "خسارة"];
const rank = (p) => -PRIORITY.indexOf(p);
const late = (d, done) => d && !done && d < today();
const due = (d, done) => d ? h`<span class="${late(d, done) ? "neg" : ""}">${late(d, done) ? "متأخرة: " : ""}${date(d)}</span>` : "";
const pick = (list, prop) => (e) => list.find((x) => String(x.id) === e.dataset[prop]);
// Filters survive re-rendering after a save.
const F = { taskClient: "", taskWho: "", contentClient: "", contentMonth: thisMonth(), clientStatus: "", q: "" };

// ================= tasks =================
export async function taskForm(t = {}) {
  const isNew = !t.id, edit = can("tasks", "edit"), ro = !isNew && !edit, mine = t.assignee_id === S.me.id;
  const projects = can("projects") ? await run(sb.from("projects").select("id,name").order("created_at", { ascending: false })) : [];
  const fields = [
    { k: "title", l: "التاسك", req: 1, wide: 1, ro },
    { k: "client_id", l: "العميل", t: "select", o: clientOpts(), ro }, { k: "service_id", l: "الخدمة", t: "select", o: serviceOpts(), old: serviceName, ro },
    { k: "assignee_id", l: "المسؤول", t: "select", o: teamOpts(), old: who, ro }, { k: "due_date", l: "التسليم", t: "date", ro },
    { k: "priority", l: "الأولوية", t: "select", o: PRIORITY, req: 1, d: "متوسطة", ro }, { k: "status", l: "الحالة", t: "select", o: TASK, req: 1, d: "جديدة", ro: ro && !mine },
    ...(projects.length ? [{ k: "project_id", l: "المشروع", t: "select", o: projects.map((p) => [p.id, p.name]), ro }] : []),
    { k: "description", l: "التفاصيل", t: "textarea", ro }, { k: "link", l: "لينك التسليم", wide: 1, ro: ro && !mine },
  ];
  form({ title: isNew ? "تاسك جديد" : "تفاصيل التاسك", fields, value: t, onSave: (v) => save("tasks", v, t.id),
    onDelete: !isNew && can("tasks", "delete") ? () => remove("tasks", t.id) : null,
    extra: isNew ? "" : h`<div class="comments"><h3>التعليقات</h3><ul class="list" id="cm"></ul><form class="send" id="cmf" style="margin-top:12px"><input id="cmi" aria-label="تعليق" placeholder="اكتب تعليق" maxlength="2000" required><button class="btn">إرسال</button></form></div>` });
  if (isNew) return;
  const load = async () => {
    const c = await run(sb.from("task_comments").select("*").eq("task_id", t.id).order("id"));
    if ($("cm")) put($("cm"), c.length ? c.map((x) => h`<li><div><div class="sm muted">${who(x.user_id)}، ${stamp(x.created_at)}</div>${x.body}</div></li>`) : h`<li class="muted">مفيش تعليقات.</li>`);
  };
  $("cmf").onsubmit = async (e) => { e.preventDefault(); const body = $("cmi").value.trim(); if (!body) return;
    try { await run(sb.from("task_comments").insert({ task_id: t.id, body })); $("cmi").value = ""; await load(); } catch (x) { toast(x.message, true); } };
  load().catch((x) => toast(x.message, true));
}
export const taskList = (tasks, showWho) => tasks.length ? h`<ul class="list">${tasks.map((t) => h`<li><div><button class="link" data-task="${t.id}">${t.title}</button><div class="sm muted">${[clientName(t.client_id), showWho && who(t.assignee_id)].filter(Boolean).join("، ")}</div></div><span class="sm">${due(t.due_date, t.status === "مكتملة")}</span>${tag(t.status)}</li>`)}</ul>` : h`<p class="empty">مفيش تاسكات.</p>`;
export const bindTasks = (root, tasks) => root.querySelectorAll("[data-task]").forEach((b) => (b.onclick = () => taskForm(pick(tasks, "task")(b))));

function board(root, lanes, items, card, move) {
  put(root, h`<div class="board">${lanes.map((l) => { const x = items.filter((i) => i.status === l); return h`<div class="lane" data-lane="${l}"><h2>${l}<span>${x.length}</span></h2>${x.map(card)}</div>`; })}</div>`);
  root.querySelectorAll(".card[draggable=true]").forEach((c) => (c.ondragstart = (e) => e.dataTransfer.setData("text/plain", c.dataset.id)));
  root.querySelectorAll(".lane").forEach((l) => {
    l.ondragover = (e) => { e.preventDefault(); l.classList.add("over"); }; l.ondragleave = () => l.classList.remove("over");
    l.ondrop = (e) => { e.preventDefault(); l.classList.remove("over"); const i = items.find((x) => x.id === e.dataTransfer.getData("text/plain")); if (i && i.status !== l.dataset.lane) move(i, l.dataset.lane); };
  });
  root.querySelectorAll("[data-move]").forEach((s) => (s.onchange = () => move(items.find((x) => x.id === s.dataset.move), s.value)));
}
export async function tasksPage(el) {
  const tasks = await all(() => sb.from("tasks").select("*").or(`status.neq.مكتملة,completed_at.gte.${addDays(today(), -30)}`).order("due_date", { nullsFirst: false }).order("id"));
  put(el, h`<div class="head"><div><h1>التاسكات</h1><p>المكتملة بتفضل ظاهرة 30 يوم</p></div><div class="row">
    <select id="fc" aria-label="العميل">${opts(clientOpts(), F.taskClient, "كل العملاء")}</select>
    ${can("tasks") ? h`<select id="fw" aria-label="المسؤول">${opts(teamOpts(), F.taskWho, "كل الفريق")}</select>` : ""}
    ${can("tasks", "create") ? h`<button class="btn primary" id="add">تاسك جديد</button>` : ""}</div></div><div id="b"></div>`);
  const draw = () => {
    const list = tasks.filter((t) => (!F.taskClient || t.client_id === F.taskClient) && (!F.taskWho || t.assignee_id === F.taskWho)).sort((a, b) => rank(a.priority) - rank(b.priority) || (a.due_date || "9") .localeCompare(b.due_date || "9"));
    const movable = (t) => can("tasks", "edit") || t.assignee_id === S.me.id;
    board($("b"), TASK, list, (t) => h`<div class="card" data-id="${t.id}" draggable="${movable(t)}"><button class="link" data-task="${t.id}">${t.title}</button>
      <div class="row">${clientName(t.client_id)}${t.priority === "عالية" || t.priority === "عاجلة" ? tag(t.priority) : ""}</div><div class="row">${who(t.assignee_id) || "من غير مسؤول"} ${due(t.due_date, t.status === "مكتملة")}</div>
      ${movable(t) ? h`<select data-move="${t.id}" aria-label="حالة التاسك">${opts(TASK, t.status)}</select>` : ""}</div>`,
      (t, status) => act(null, () => save("tasks", { status }, t.id), "اتنقل إلى: " + status));
    bindTasks($("b"), tasks);
  };
  $("fc").onchange = (e) => { F.taskClient = e.target.value; draw(); };
  if ($("fw")) $("fw").onchange = (e) => { F.taskWho = e.target.value; draw(); };
  if ($("add")) $("add").onclick = () => taskForm({ client_id: F.taskClient, assignee_id: F.taskWho });
  draw();
}

// ================= content & shoots =================
export function contentForm(c = {}) {
  const isNew = !c.id, ro = !isNew && !can("content", "edit"), own = ro && c.owner_id !== S.me.id;
  form({ title: isNew ? "محتوى جديد" : "تفاصيل المحتوى", value: c, fields: [
    { k: "title", l: "العنوان أو الفكرة", req: 1, wide: 1, ro }, { k: "client_id", l: "العميل", t: "select", o: clientOpts(), ro }, { k: "kind", l: "النوع", t: "select", o: KINDS, ro },
    { k: "service_id", l: "محسوب على خدمة", t: "select", o: serviceOpts("content"), old: serviceName, ro }, { k: "owner_id", l: "المسؤول", t: "select", o: teamOpts(), old: who, ro },
    { k: "publish_date", l: "تاريخ النشر", t: "date", ro }, { k: "publish_time", l: "ساعة النشر", t: "time", ro }, { k: "status", l: "الحالة", t: "select", o: CONTENT, req: 1, d: "فكرة", ro: own },
    { k: "platforms", l: "المنصات", t: "multi", o: PLATFORMS, d: [], ro }, { k: "script", l: "السكريبت", t: "textarea", ro: own }, { k: "caption", l: "الكابشن والهاشتاجات", t: "textarea", ro: own },
    { k: "link", l: "لينك الملفات", wide: 1, ro: own }, { k: "notes", l: "ملاحظات", t: "textarea", ro: own }],
    onSave: (v) => save("content_items", v, c.id), onDelete: !isNew && can("content", "delete") ? () => remove("content_items", c.id) : null });
}
export function shootForm(s = {}) {
  const ro = s.id && !can("content", "edit");
  form({ title: s.id ? "جلسة تصوير" : "جلسة تصوير جديدة", value: s, fields: [
    { k: "title", l: "الجلسة", req: 1, wide: 1, ro }, { k: "client_id", l: "العميل", t: "select", o: clientOpts(), ro }, { k: "owner_id", l: "المسؤول", t: "select", o: teamOpts(), old: who, ro },
    { k: "shoot_date", l: "اليوم", t: "date", req: 1, ro }, { k: "start_time", l: "الساعة", t: "time", ro }, { k: "location", l: "المكان", ro }, { k: "status", l: "الحالة", t: "select", o: ["مجدول", "تم", "مؤجل", "ملغي"], req: 1, d: "مجدول", ro },
    { k: "notes", l: "المطلوب تصويره والمعدات", t: "textarea", ro }], onSave: (v) => save("shoots", v, s.id), onDelete: s.id && can("content", "delete") ? () => remove("shoots", s.id) : null });
}
export async function contentPage(el) {
  const m = F.contentMonth, a = monthStart(m), b = monthEnd(m);
  const [items, shoots, loose] = await Promise.all([
    all(() => sb.from("content_items").select("*").gte("publish_date", a).lte("publish_date", b).order("publish_date").order("publish_time").order("id")),
    all(() => sb.from("shoots").select("*").gte("shoot_date", a).lte("shoot_date", b).order("shoot_date").order("start_time").order("id")),
    all(() => sb.from("content_items").select("*").is("publish_date", null).neq("status", "تم النشر").order("created_at").order("id"))]);
  const add = can("content", "create");
  put(el, h`<div class="head"><div><h1>خطة المحتوى</h1><p>${monthName(m)}</p></div><div class="row"><button class="btn" id="prev">السابق</button><input type="month" id="mo" value="${m}" aria-label="الشهر"><button class="btn" id="next">التالي</button>
    <select id="fc" aria-label="العميل">${opts(clientOpts(), F.contentClient, "كل العملاء")}</select>${add ? h`<button class="btn" id="adds">جلسة تصوير</button><button class="btn primary" id="add">محتوى جديد</button>` : ""}</div></div><div id="cal"></div>`);
  const go = (x) => { if (x) { F.contentMonth = x; refresh(); } };
  $("prev").onclick = () => go(addMonths(m, -1)); $("next").onclick = () => go(addMonths(m, 1)); $("mo").onchange = (e) => go(e.target.value);
  const draw = () => {
    const f = (x) => !F.contentClient || x.client_id === F.contentClient, days = Number(b.slice(8));
    const lead = (new Date(a + "T00:00:00Z").getUTCDay() + 1) % 7;   // week starts Saturday
    const ev = (c) => h`<button class="ev ${c.status === "تم النشر" ? "good" : late(c.publish_date) ? "bad" : ""}" data-c="${c.id}" title="${c.title}، ${c.status}">${clientName(c.client_id) ? clientName(c.client_id) + ": " : ""}${c.title}</button>`;
    const cells = Array.from({ length: days }, (_, i) => { const d = m + "-" + String(i + 1).padStart(2, "0"), cs = items.filter((x) => x.publish_date === d && f(x)), ss = shoots.filter((x) => x.shoot_date === d && f(x));
      return h`<div class="${d === today() ? "today" : ""} ${cs.length + ss.length ? "" : "none"}"><button class="d" data-d="${d}" ${add ? "" : h`disabled`}>${i + 1}<span> ${monthName(m, true)}</span></button>${ss.map((s) => h`<button class="ev shoot" data-s="${s.id}">تصوير${s.start_time ? " " + s.start_time.slice(0, 5) : ""}: ${s.title}</button>`)}${cs.map(ev)}</div>`; });
    const lo = loose.filter(f), shown = items.filter(f);
    put($("cal"), h`<p class="sm muted" style="margin-bottom:10px">${shown.length} قطعة محتوى، اتنشر منها ${shown.filter((x) => x.status === "تم النشر").length}. الأخضر اتنشر، الأحمر معاده فات، الأزرق جلسة تصوير.</p>
      <div class="cal">${["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"].map((x) => h`<div class="dow">${x}</div>`)}${Array.from({ length: lead }, () => h`<div class="off"></div>`)}${cells}${Array.from({ length: (7 - (lead + days) % 7) % 7 }, () => h`<div class="off"></div>`)}</div>
      ${shown.length + shoots.filter(f).length ? "" : h`<p class="empty">الشهر ده لسه فاضي. ممكن تعمل خطته كلها مرة واحدة من صفحة العميل.</p>`}
      ${lo.length ? h`<section class="box" style="margin-top:26px"><h2>أفكار من غير تاريخ</h2><ul class="list">${lo.map((c) => h`<li><button class="link" data-c="${c.id}">${c.title}</button><span class="sm muted">${clientName(c.client_id)}</span>${tag(c.status)}</li>`)}</ul></section>` : ""}`);
    el.querySelectorAll("[data-c]").forEach((x) => (x.onclick = () => contentForm(pick([...items, ...loose], "c")(x)))); el.querySelectorAll("[data-s]").forEach((x) => (x.onclick = () => shootForm(pick(shoots, "s")(x))));
    el.querySelectorAll("[data-d]").forEach((x) => (x.onclick = () => contentForm({ publish_date: x.dataset.d, client_id: F.contentClient })));
  };
  $("fc").onchange = (e) => { F.contentClient = e.target.value; draw(); };
  if (add) { $("add").onclick = () => contentForm({ client_id: F.contentClient }); $("adds").onclick = () => shootForm({ client_id: F.contentClient }); }
  draw();
}

// ================= clients =================
const clientFields = () => [
  { k: "name", l: "اسم العميل أو البراند", req: 1, wide: 1 }, { k: "contact_name", l: "الشخص المسؤول" }, { k: "phone", l: "الموبايل", t: "tel" }, { k: "email", l: "الإيميل", t: "email" }, { k: "industry", l: "المجال" },
  { k: "status", l: "الحالة", t: "select", o: CLIENT, req: 1, d: "نشط" }, { k: "account_manager_id", l: "مدير الحساب", t: "select", o: teamOpts(), old: who },
  { k: "links", l: "لينكات الصفحات", t: "textarea" }, { k: "brief", l: "البريف: الجمهور، النبرة، الممنوعات", t: "textarea" }, { k: "notes", l: "ملاحظات", t: "textarea" }];
const saved = async (p) => { await p; await loadRefs(); };
export async function clientsPage(el) {
  const list = await all(() => sb.from("clients").select("*").order("name").order("id")), cs = await all(() => sb.from("client_services").select("client_id,service_id").eq("is_active", true).order("id"));
  put(el, h`<div class="head"><div><h1>العملاء</h1><p>${list.filter((c) => c.status === "نشط").length} عميل نشط</p></div><div class="row"><input id="q" type="search" placeholder="بحث بالاسم أو الرقم" aria-label="بحث" value="${F.q}"><select id="fs" aria-label="الحالة">${opts(CLIENT, F.clientStatus, "كل الحالات")}</select>${can("clients", "create") ? h`<button class="btn primary" id="add">عميل جديد</button>` : ""}</div></div><div id="t"></div>`);
  const draw = () => put($("t"), table(["العميل", "الحالة", "الخدمات", "مدير الحساب", "الموبايل"], list.filter((c) => (!F.clientStatus || c.status === F.clientStatus) && (c.name + (c.phone || "")).toLowerCase().includes(F.q.toLowerCase()))
    .map((c) => [h`<a href="#/client/${c.id}"><b>${c.name}</b></a>`, tag(c.status), h`<span class="sm muted">${cs.filter((x) => x.client_id === c.id).map((x) => serviceName(x.service_id)).join("، ") || "لسه متحددتش"}</span>`, who(c.account_manager_id), h`<bdi>${c.phone}</bdi>`]), "مفيش عملاء هنا. ابدأ بإضافة أول عميل."));
  $("q").oninput = (e) => { F.q = e.target.value; draw(); }; $("fs").onchange = (e) => { F.clientStatus = e.target.value; draw(); };
  if ($("add")) $("add").onclick = () => form({ title: "عميل جديد", fields: clientFields(), onSave: (v) => saved(save("clients", v)) });
  draw();
}
function clientServiceForm(cid, x = {}, used = []) {
  form({ title: x.id ? "الخدمة ومسؤوليتنا فيها" : "إضافة خدمة للعميل", value: x, note: "العدد الشهري هو اللي بيتحسب عليه الالتزام وبيتعمل منه خطة الشهر.", fields: [
    { k: "service_id", l: "الخدمة", t: "select", req: 1, wide: 1, o: serviceOpts().filter(([id]) => id === x.service_id || !used.includes(id)), old: serviceName }, { k: "monthly_qty", l: "العدد الشهري", t: "int", d: 1, max: 200 }, { k: "assignee_id", l: "المسؤول عنها", t: "select", o: teamOpts(), old: who },
    { k: "scope", l: "المطلوب مننا بالتفصيل", t: "textarea" }, { k: "is_active", l: "شغالة حاليًا", t: "check", d: true }],
    onSave: (v) => save("client_services", { ...v, client_id: cid }, x.id), onDelete: x.id && can("clients", "delete") ? () => remove("client_services", x.id) : null });
}
export async function clientPage(el, id) {
  const m = thisMonth(), a = monthStart(m), b = monthEnd(m), fin = can("finance");
  const [c] = await run(sb.from("clients").select("*").eq("id", id));
  if (!c) return put(el, h`<p class="empty">العميل مش موجود أو مش مسموح لك تشوفه.</p>`);
  const [cs, tasks, items, camps, shoots, contract, inv, led] = await Promise.all([
    run(sb.from("client_services").select("*").eq("client_id", id).order("created_at")),
    all(() => sb.from("tasks").select("*").eq("client_id", id).or(`status.neq.مكتملة,and(due_date.gte.${a},due_date.lte.${b})`).order("due_date").order("id")),
    all(() => sb.from("content_items").select("*").eq("client_id", id).gte("publish_date", a).lte("publish_date", b).order("publish_date").order("id")),
    run(sb.from("campaigns").select("*").eq("client_id", id).order("start_date", { ascending: false }).limit(20)),
    run(sb.from("shoots").select("*").eq("client_id", id).gte("shoot_date", today()).order("shoot_date").limit(20)),
    fin ? run(sb.from("client_contracts").select("*").eq("client_id", id).maybeSingle()) : null,
    fin ? all(() => sb.from("invoice_balances").select("*").eq("client_id", id).order("issue_date", { ascending: false }).order("number", { ascending: false })) : [],
    fin ? all(() => sb.from("ledger_summary").select("*").eq("client_id", id).order("month").order("kind").order("category").order("payment_method")) : []]);
  const open = tasks.filter((t) => t.status !== "مكتملة"), edit = can("clients", "edit");
  // null when this viewer may not see the underlying work, so it is never shown as "0 delivered".
  const done = (s) => { const sv = S.services.find((x) => x.id === s.service_id); if (!can(sv?.tracked_in || "tasks")) return null; return sv?.tracked_in === "content" ? items.filter((i) => i.service_id === s.service_id && i.status === "تم النشر").length : tasks.filter((t) => t.service_id === s.service_id && t.status === "مكتملة" && t.due_date >= a && t.due_date <= b).length; };
  const tot = (kind, cat) => sum(led.filter((l) => l.kind === kind && (cat ? l.category === cat : l.in_profit)), (l) => l.total), AD = "ميزانية إعلانات عميل";
  const trust = tot("إيراد", AD) - tot("مصروف", AD);
  put(el, h`<div class="head"><div><p><a href="#/clients">العملاء</a></p><h1>${c.name}</h1><div class="row sm muted" style="margin-top:6px">${tag(c.status)} ${c.industry} ${c.contact_name} <bdi>${c.phone}</bdi> <bdi>${c.email}</bdi> ${c.account_manager_id ? "مدير الحساب: " + who(c.account_manager_id) : ""}</div></div>
    <div class="row">${edit ? h`<button class="btn" id="ed">تعديل البيانات</button>` : ""}${can("tasks", "create") ? h`<button class="btn" id="nt">تاسك</button>` : ""}${can("content", "create") ? h`<button class="btn" id="nc">محتوى</button>` : ""}</div></div>
  ${fin ? h`<div class="stats"><div><span>الاشتراك الشهري</span><b>${money(contract?.monthly_fee)}</b><small>${contract?.renewal_date ? "التجديد " + date(contract.renewal_date) : "مفيش تاريخ تجديد"}</small></div><div><span>المتبقي عليه</span><b>${money(sum(inv, (i) => i.remaining))}</b></div><div><span>إجمالي المحصّل منه</span><b>${money(tot("إيراد"))}</b></div><div><span>مصروفات مسجلة عليه</span><b>${money(tot("مصروف"))}</b></div><div><span>رصيد ميزانية إعلاناته عندنا</span><b>${money(trust)}</b></div></div>` : ""}
  <section class="box"><div class="row"><h2>مسؤولياتنا تجاه العميل، ${monthName(m)}</h2><div class="row">${edit ? h`<button class="btn small" id="as">إضافة خدمة</button>` : ""}${can("tasks", "create") && can("content", "create") && cs.length ? h`<button class="btn small" id="pl">إنشاء خطة ${monthName(m, true)}</button><button class="btn small" id="pn">خطة ${monthName(addMonths(m, 1), true)}</button>` : ""}</div></div>
    ${table(["الخدمة", "المسؤول", "اتسلّم الشهر ده", "المطلوب"], cs.map((s) => { const d = done(s), q = s.monthly_qty; return [edit ? h`<button class="link" data-cs="${s.id}">${serviceName(s.service_id)}</button>` : serviceName(s.service_id), who(s.assignee_id) || h`<span class="neg">من غير مسؤول</span>`, !s.is_active ? tag("متوقف") : d === null ? "—" : q ? h`<div class="row"><span class="num">${d} من ${q}</span><div class="meter ${d >= q ? "done" : ""}" style="flex:1"><i style="width:${Math.min(100, d / q * 100)}%"></i></div></div>` : h`<span class="num">${d}</span>`, h`<span class="sm muted">${s.scope}</span>`]; }), "حدد الخدمات اللي بنقدمها للعميل، ومين مسؤول عن كل واحدة.")}</section>
  <div class="cols"><section class="box"><h2>تاسكات مفتوحة (${open.length})</h2>${taskList(open, true)}</section>
  <section class="box"><h2>محتوى الشهر (${items.length})</h2>${items.length ? h`<ul class="list">${items.map((i) => h`<li><button class="link" data-c="${i.id}">${i.title}</button><span class="sm muted">${date(i.publish_date)}</span>${tag(i.status)}</li>`)}</ul>` : h`<p class="empty">مفيش محتوى للشهر ده.</p>`}</section>
  ${camps.length ? h`<section class="box"><h2>الحملات الإعلانية</h2><ul class="list">${camps.map((x) => h`<li><button class="link" data-ad="${x.id}">${x.name}</button><span class="sm">${n(x.spend)} من ${n(x.budget)}</span>${tag(x.status)}</li>`)}</ul></section>` : ""}
  ${shoots.length ? h`<section class="box"><h2>جلسات تصوير جاية</h2><ul class="list">${shoots.map((x) => h`<li><button class="link" data-s="${x.id}">${x.title}</button><span class="sm muted">${date(x.shoot_date)}</span>${tag(x.status)}</li>`)}</ul></section>` : ""}</div>
  ${fin ? h`<section class="box"><div class="row"><h2>العقد والفواتير</h2><div class="row">${can("finance", contract ? "edit" : "create") ? h`<button class="btn small" id="ct">${contract ? "تعديل العقد" : "تسجيل العقد"}</button>` : ""}${can("finance", "create") ? h`<button class="btn small" id="ni">فاتورة جديدة</button>` : ""}</div></div><div id="inv"></div></section>` : ""}
  ${c.brief || c.links || c.notes ? h`<section class="box"><h2>البريف والملاحظات</h2>${[["البريف", c.brief], ["اللينكات", c.links], ["ملاحظات", c.notes]].filter((x) => x[1]).map(([t, v]) => h`<h3 style="margin-top:12px">${t}</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere">${v}</p>`)}</section>` : ""}`);
  bindTasks(el, tasks); const on = (i, f) => $(i) && ($(i).onclick = f);
  el.querySelectorAll("[data-c]").forEach((x) => (x.onclick = () => contentForm(pick(items, "c")(x)))); el.querySelectorAll("[data-ad]").forEach((x) => (x.onclick = () => adForm(pick(camps, "ad")(x)))); el.querySelectorAll("[data-s]").forEach((x) => (x.onclick = () => shootForm(pick(shoots, "s")(x))));
  el.querySelectorAll("[data-cs]").forEach((x) => (x.onclick = () => clientServiceForm(id, pick(cs, "cs")(x))));
  on("ed", () => form({ title: "بيانات العميل", fields: clientFields(), value: c, onSave: (v) => saved(save("clients", v, id)), onDelete: can("clients", "delete") ? async () => { await remove("clients", id); await loadRefs(); location.hash = "#/clients"; } : null }));
  on("nt", () => taskForm({ client_id: id })); on("nc", () => contentForm({ client_id: id })); on("as", () => clientServiceForm(id, {}, cs.map((x) => x.service_id)));
  const plan = (mm) => (e) => act(e.target, () => run(sb.rpc("generate_month_plan", { p_client: id, p_month: monthStart(mm) })), (k) => k ? `اتعمل ${k} عنصر في خطة ${monthName(mm)}` : "خطة الشهر كاملة، مفيش حاجة ناقصة");
  on("pl", plan(m)); on("pn", plan(addMonths(m, 1)));
  if (fin) { const r = invoiceRows($("inv"), inv); on("ct", () => contractForm(id, contract)); on("ni", () => r.create(id)); }
}

// ================= services =================
export async function servicesPage(el) {
  const cs = can("clients") ? await all(() => sb.from("client_services").select("service_id").eq("is_active", true).order("id")) : [];
  put(el, h`<div class="head"><div><h1>الخدمات</h1><p>كل اللي الشركة بتقدمه، وبيتربط بالعملاء والتاسكات</p></div>${can("services", "create") ? h`<button class="btn primary" id="add">خدمة جديدة</button>` : ""}</div>${table(["الخدمة", "القسم", "السعر", "عملاء بيستخدموها", "الحالة"], S.services.map((s) => [can("services", "edit") ? h`<button class="link" data-sv="${s.id}">${s.name}</button>` : s.name, s.category, Number(s.list_price) ? h`${money(s.list_price)} / ${s.unit}` : h`<span class="muted">لسه متحددش</span>`, cs.filter((x) => x.service_id === s.id).length, tag(s.is_active ? "نشط" : "متوقف")]))}`);
  const open = (s = {}) => form({ title: s.id ? "تعديل خدمة" : "خدمة جديدة", value: s, fields: [{ k: "name", l: "الخدمة", req: 1, wide: 1 }, { k: "category", l: "القسم", req: 1 }, { k: "unit", l: "الوحدة", req: 1, d: "قطعة" }, { k: "list_price", l: "سعر الوحدة", t: "money", d: 0 },
    { k: "tracked_in", l: "التسليم بيتحسب من", t: "select", req: 1, o: [["tasks", "التاسكات المكتملة"], ["content", "المحتوى المنشور"]], d: "tasks" }, { k: "content_kind", l: "نوع المحتوى", t: "select", o: KINDS }, { k: "sort", l: "الترتيب", t: "int", d: 100 }, { k: "description", l: "الوصف", t: "textarea" }, { k: "is_active", l: "متاحة", t: "check", d: true }],
    onSave: (v) => saved(save("services", v, s.id)), onDelete: s.id && can("services", "delete") ? () => saved(remove("services", s.id)) : null });
  if ($("add")) $("add").onclick = () => open(); el.querySelectorAll("[data-sv]").forEach((x) => (x.onclick = () => open(pick(S.services, "sv")(x))));
}

// ================= ads =================
export function adForm(x = {}) {
  const ro = x.id && !can("ads", "edit");
  form({ title: x.id ? "الحملة" : "حملة جديدة", value: x, note: "حدّث الأرقام من مدير الإعلانات، والتكلفة والعائد بيتحسبوا لوحدهم.", fields: [
    { k: "name", l: "الحملة", req: 1, wide: 1 }, { k: "client_id", l: "العميل", t: "select", o: clientOpts() }, { k: "owner_id", l: "المسؤول", t: "select", o: teamOpts(), old: who }, { k: "platform", l: "المنصة", t: "select", req: 1, o: ["فيسبوك وإنستجرام", "تيك توك", "جوجل", "سناب شات", "لينكدإن", "أخرى"], d: "فيسبوك وإنستجرام" }, { k: "objective", l: "الهدف", t: "select", o: ["رسائل", "ليدز", "مبيعات", "زيارات", "تفاعل", "وعي", "مشاهدات"] },
    { k: "start_date", l: "البداية", t: "date" }, { k: "end_date", l: "النهاية", t: "date" }, { k: "budget", l: "الميزانية", t: "money" }, { k: "spend", l: "المصروف فعليًا", t: "money" }, { k: "impressions", l: "مرات الظهور", t: "int" }, { k: "clicks", l: "النقرات", t: "int" }, { k: "results", l: "النتائج", t: "int" }, { k: "revenue", l: "مبيعات من الحملة", t: "money" }, { k: "status", l: "الحالة", t: "select", req: 1, o: ["تجهيز", "شغالة", "متوقفة", "منتهية"], d: "تجهيز" }, { k: "notes", l: "ملاحظات وتحليل", t: "textarea" }].map((f) => ({ ...f, ro })),
    onSave: (v) => save("campaigns", v, x.id), onDelete: x.id && can("ads", "delete") ? () => remove("campaigns", x.id) : null });
}
export async function adsPage(el) {
  const list = await all(() => sb.from("campaigns").select("*").order("start_date", { ascending: false }).order("id")), live = list.filter((x) => x.status === "شغالة"), div = (a, b) => Number(b) ? n(a / b) : "—";
  put(el, h`<div class="head"><div><h1>الإعلانات الممولة</h1><p>${live.length} حملة شغالة</p></div>${can("ads", "create") ? h`<button class="btn primary" id="add">حملة جديدة</button>` : ""}</div>
  ${live.length ? h`<div class="stats"><div><span>ميزانية الشغالة</span><b>${money(sum(live, (x) => x.budget))}</b></div><div><span>اتصرف منها</span><b>${money(sum(live, (x) => x.spend))}</b></div><div><span>النتائج</span><b>${n(sum(live, (x) => x.results))}</b></div></div>` : ""}
  ${table(["الحملة", "العميل", "الحالة", "المصروف", "نسبة النقر", "تكلفة النقرة", "تكلفة النتيجة", "العائد ROAS"], list.map((x) => [h`<button class="link" data-ad="${x.id}">${x.name}</button><div class="sm muted">${x.platform}${x.end_date ? "، لحد " + date(x.end_date) : ""}</div>`, clientName(x.client_id), tag(x.status), h`<span class="num ${Number(x.budget) && Number(x.spend) > Number(x.budget) ? "neg" : ""}">${n(x.spend)} من ${n(x.budget)}</span>`, x.impressions ? n(x.clicks / x.impressions * 100) + "%" : "—", div(x.spend, x.clicks), div(x.spend, x.results), Number(x.spend) && Number(x.revenue) ? n(x.revenue / x.spend) + "x" : "—"]), "مفيش حملات لسه.")}`);
  if ($("add")) $("add").onclick = () => adForm(); el.querySelectorAll("[data-ad]").forEach((x) => (x.onclick = () => adForm(pick(list, "ad")(x))));
}

// ================= sales =================
export async function salesPage(el) {
  const list = await all(() => sb.from("sales_leads").select("*").order("created_at", { ascending: false }).order("id")), open = list.filter((x) => !["تم التعاقد", "خسارة"].includes(x.status)), edit = can("sales", "edit");
  put(el, h`<div class="head"><div><h1>المبيعات</h1><p>${open.length} فرصة مفتوحة بقيمة ${money(sum(open, (x) => x.deal_value))}</p></div>${can("sales", "create") ? h`<button class="btn primary" id="add">عميل محتمل</button>` : ""}</div><div id="b"></div>`);
  const openForm = (x = {}) => { form({ title: x.id ? "عميل محتمل" : "عميل محتمل جديد", value: x, fields: [{ k: "name", l: "الاسم", req: 1 }, { k: "phone", l: "الموبايل", t: "tel" }, { k: "source", l: "جه منين", t: "select", o: ["فيسبوك", "إنستجرام", "واتساب", "ترشيح", "إعلان", "الموقع", "أخرى"] }, { k: "service", l: "مهتم بإيه" }, { k: "deal_value", l: "القيمة المتوقعة", t: "money" }, { k: "owner_id", l: "المسؤول", t: "select", o: teamOpts(), old: who, d: S.me.id }, { k: "status", l: "المرحلة", t: "select", o: LEAD, req: 1, d: "جديد" }, { k: "next_follow_up", l: "المتابعة الجاية", t: "date" }, { k: "notes", l: "ملاحظات", t: "textarea" }].map((f) => ({ ...f, ro: x.id && !edit })),
    onSave: (v) => save("sales_leads", v, x.id), onDelete: x.id && can("sales", "delete") ? () => remove("sales_leads", x.id) : null, extra: x.id && !x.client_id && edit && can("clients", "create") ? h`<div class="comments"><button class="btn" id="cv">تحويله لعميل فعلي</button></div>` : "" });
    if ($("cv")) $("cv").onclick = async (e) => { e.target.disabled = true; try { const id = await run(sb.rpc("convert_lead", { p_lead: x.id })); await loadRefs(); closeDlg(); toast("بقى عميل. حدد خدماته وعقده"); location.hash = "#/client/" + id; } catch (err) { toast(err.message, true); e.target.disabled = false; } }; };
  board($("b"), LEAD, list, (x) => h`<div class="card" data-id="${x.id}" draggable="${edit}"><button class="link" data-l="${x.id}">${x.name}</button><div class="row">${x.service} ${Number(x.deal_value) ? money(x.deal_value) : ""}</div><div class="row">${who(x.owner_id)} ${x.next_follow_up && open.includes(x) ? h`<span class="${x.next_follow_up < today() ? "neg" : ""}">متابعة ${date(x.next_follow_up)}</span>` : ""}</div>${edit ? h`<select data-move="${x.id}" aria-label="المرحلة">${opts(LEAD, x.status)}</select>` : ""}</div>`, (x, status) => act(null, () => save("sales_leads", { status }, x.id), "اتنقل إلى: " + status));
  if ($("add")) $("add").onclick = () => openForm(); el.querySelectorAll("[data-l]").forEach((b) => (b.onclick = () => openForm(pick(list, "l")(b))));
}

// ================= projects =================
export async function projectsPage(el) {
  const list = await all(() => sb.from("projects").select("*").order("due_date").order("id")), edit = can("projects", "edit");
  put(el, h`<div class="head"><div><h1>المشاريع</h1><p>شغل المرة الواحدة: هوية بصرية، موقع، إطلاق منتج</p></div>${can("projects", "create") ? h`<button class="btn primary" id="add">مشروع جديد</button>` : ""}</div>${table(["المشروع", "العميل", "المسؤول", "الإنجاز", "التسليم", "الحالة"], list.map((p) => [h`<button class="link" data-p="${p.id}">${p.name}</button>`, clientName(p.client_id), who(p.owner_id), h`<div class="row"><span class="num">${p.progress}%</span><div class="meter ${p.progress === 100 ? "done" : ""}" style="flex:1"><i style="width:${p.progress}%"></i></div></div>`, due(p.due_date, p.status === "مكتمل"), tag(p.status)]), "مفيش مشاريع لسه.")}`);
  const open = (p = {}) => form({ title: p.id ? "المشروع" : "مشروع جديد", value: p, fields: [{ k: "name", l: "المشروع", req: 1, wide: 1 }, { k: "client_id", l: "العميل", t: "select", o: clientOpts() }, { k: "owner_id", l: "المسؤول", t: "select", o: teamOpts(), old: who }, { k: "due_date", l: "التسليم", t: "date" }, { k: "progress", l: "نسبة الإنجاز %", t: "int", max: 100, d: 0 }, { k: "status", l: "الحالة", t: "select", req: 1, o: ["جديد", "جاري", "متوقف", "مكتمل"], d: "جديد" }, { k: "description", l: "التفاصيل", t: "textarea" }].map((f) => ({ ...f, ro: p.id && !edit })), onSave: (v) => save("projects", v, p.id), onDelete: p.id && can("projects", "delete") ? () => remove("projects", p.id) : null });
  if ($("add")) $("add").onclick = () => open(); el.querySelectorAll("[data-p]").forEach((x) => (x.onclick = () => open(pick(list, "p")(x))));
}
