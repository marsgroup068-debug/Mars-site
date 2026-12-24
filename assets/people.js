// Dashboard, my page, team & permissions, chat, activity log.
import { S, sb, $, h, put, can, isOwner, run, all, save, remove, form, act, openDlg, closeDlg, refresh, toast, confirmDlg, table, tag, opts, date, clock, stamp, today, thisMonth, addDays, monthStart, monthEnd, monthName, money, n, sum, who, clientName, serviceName, loadRefs, ROLES, MODULES, SUPABASE_URL, SUPABASE_ANON_KEY, errorText } from "./core.js";
import { taskList, bindTasks, contentForm, shootForm, taskForm } from "./work.js";
import { ledger, totals, moneyChart, salaryOf, invoiceState } from "./money.js";

const punchBox = (a) => h`<div class="row"><span class="muted">${a ? h`حضور ${clock(a.check_in)}${a.check_out ? h`، انصراف ${clock(a.check_out)}` : ""}` : "لسه مسجلتش حضور النهارده"}</span><button class="btn" id="punch">${a ? "تسجيل انصراف" : "تسجيل حضور"}</button></div>`;
const bindPunch = () => $("punch") && ($("punch").onclick = (e) => act(e.target, () => run(sb.rpc("punch")), "اتسجل"));
const myDay = () => run(sb.from("attendance").select("*").eq("user_id", S.me.id).eq("day", today()).maybeSingle());

export async function dashboard(el) {
  const fin = can("finance"), seeAll = can("tasks"), t0 = today(), soon = addDays(t0, 30);
  const [day, tasks, content, shoots, led, inv, contracts, leads, leaves] = await Promise.all([myDay(),
    all(() => sb.from("tasks").select("*").neq("status", "مكتملة").order("due_date").order("id")),
    all(() => sb.from("content_items").select("*").lte("publish_date", addDays(t0, 7)).neq("status", "تم النشر").order("publish_date").order("id")),
    run(sb.from("shoots").select("*").gte("shoot_date", t0).lte("shoot_date", addDays(t0, 7)).eq("status", "مجدول").order("shoot_date")),
    fin ? ledger() : [], fin ? all(() => sb.from("invoice_balances").select("*").gt("remaining", 0).order("due_date").order("id")) : [],
    fin ? run(sb.from("client_contracts").select("*").lte("renewal_date", soon).order("renewal_date")) : [],
    can("sales") ? run(sb.from("sales_leads").select("*").lte("next_follow_up", t0).not("status", "in", '("تم التعاقد","خسارة")').order("next_follow_up")) : [],
    can("team", "edit") ? run(sb.from("leave_requests").select("*").eq("status", "قيد المراجعة")) : []]);
  const mine = tasks.filter((t) => t.assignee_id === S.me.id), others = tasks.filter((t) => t.assignee_id !== S.me.id && t.due_date && t.due_date <= t0), t = totals(led, thisMonth());
  const active = (id) => S.clients.find((c) => c.id === id)?.status === "نشط", renew = contracts.filter((c) => active(c.client_id)), overdue = inv.filter((i) => invoiceState(i) === "متأخرة");
  const load = S.team.filter((p) => p.is_active).map((p) => { const x = tasks.filter((k) => k.assignee_id === p.id); return [p.full_name, x.length, x.filter((k) => k.due_date && k.due_date < t0).length]; });
  put(el, h`<div class="head"><div><h1>أهلًا، ${S.me.full_name || S.me.username}</h1><p>${date(t0)}</p></div>${punchBox(day)}</div>
  ${isOwner() && (S.team.length < 2 || !S.clients.length) ? h`<section class="box"><h2>ابدأ من هنا</h2><ul class="list">${[["#/team", "ضيف الموظفين وحدد صلاحياتهم", S.team.length > 1], ["#/clients", "ضيف العملاء والخدمات اللي بنقدمها لكل واحد", S.clients.length > 0], ["#/payroll", "حدد المرتبات الأساسية", false]].map(([u, l, d]) => h`<li><a href="${u}">${l}</a>${d ? tag("تم") : ""}</li>`)}</ul></section>` : ""}
  ${fin ? h`<div class="stats"><div><span>إيراد ${monthName(thisMonth(), true)}</span><b>${money(t.income)}</b></div><div><span>مصروفات</span><b>${money(t.expense)}</b></div><div><span>صافي الربح</span><b class="${t.net < 0 ? "neg" : "pos"}">${money(t.net)}</b></div><div><span>لينا عند العملاء</span><b>${money(sum(inv, (i) => i.remaining))}</b></div><div><span>عملاء نشطين</span><b>${S.clients.filter((c) => c.status === "نشط").length}</b></div></div>` : ""}
  <div class="cols"><section class="box"><div class="row"><h2>تاسكاتي (${mine.length})</h2>${can("tasks", "create") ? h`<button class="btn small" id="nt">تاسك جديد</button>` : ""}</div>${taskList(mine.slice(0, 12))}</section>
  <section class="box"><h2>محتوى وتصوير الأسبوع</h2>${content.length + shoots.length ? h`<ul class="list">${shoots.map((s) => h`<li><button class="link" data-s="${s.id}">تصوير: ${s.title}</button><span class="sm muted">${date(s.shoot_date)} ${s.start_time?.slice(0, 5)}</span></li>`)}${content.slice(0, 12).map((c) => h`<li><div><button class="link" data-c="${c.id}">${c.title}</button><div class="sm muted">${clientName(c.client_id)}</div></div><span class="sm ${c.publish_date < t0 ? "neg" : "muted"}">${date(c.publish_date)}</span>${tag(c.status)}</li>`)}</ul>${content.length > 12 ? h`<p class="sm"><a href="#/content">و${content.length - 12} غيرهم</a></p>` : ""}` : h`<p class="empty">مفيش حاجة مجدولة الأسبوع ده.</p>`}</section>
  ${seeAll ? h`<section class="box"><h2>شغل الفريق</h2>${table(["الموظف", "مفتوحة", "متأخرة"], load.map(([a, b, c]) => [a, b, c ? h`<b class="neg">${c}</b>` : "0"]))}</section>${others.length ? h`<section class="box"><h2>مستحق النهارده أو متأخر عند الفريق</h2>${taskList(others.slice(0, 10), true)}</section>` : ""}` : ""}
  ${overdue.length ? h`<section class="box"><h2>فواتير متأخرة</h2><ul class="list">${overdue.map((i) => h`<li><a href="#/client/${i.client_id}">${clientName(i.client_id)}</a><span class="sm neg">${date(i.due_date)}</span>${money(i.remaining)}</li>`)}</ul></section>` : ""}
  ${renew.length ? h`<section class="box"><h2>عقود محتاجة تجديد</h2><ul class="list">${renew.map((c) => h`<li><a href="#/client/${c.client_id}">${clientName(c.client_id)}</a><span class="sm ${c.renewal_date < t0 ? "neg" : ""}">${date(c.renewal_date)}</span></li>`)}</ul></section>` : ""}
  ${leads.length ? h`<section class="box"><h2>متابعات مبيعات النهارده</h2><ul class="list">${leads.map((l) => h`<li><a href="#/sales">${l.name}</a><bdi class="sm muted">${l.phone}</bdi></li>`)}</ul></section>` : ""}
  ${leaves.length ? h`<section class="box"><h2>طلبات إجازة</h2><p><a href="#/team">${leaves.length} طلب مستني ردك</a></p></section>` : ""}</div>${fin ? h`<section class="box" id="ch"></section>` : ""}`);
  bindPunch(); bindTasks(el, tasks); if ($("nt")) $("nt").onclick = () => taskForm({ assignee_id: S.me.id });
  el.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => contentForm(content.find((x) => x.id === b.dataset.c)))); el.querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => shootForm(shoots.find((x) => x.id === b.dataset.s))));
  if (fin) moneyChart($("ch"), led);
}

export async function mePage(el) {
  const id = S.me.id, m = thisMonth();
  const [day, att, leaves, resp, recs, adj, paid] = await Promise.all([myDay(), run(sb.from("attendance").select("*").eq("user_id", id).gte("day", monthStart(m)).order("day", { ascending: false })), run(sb.from("leave_requests").select("*").eq("user_id", id).order("created_at", { ascending: false }).limit(20)),
    run(sb.from("client_services").select("*").eq("assignee_id", id).eq("is_active", true)), run(sb.from("employee_records").select("*").eq("user_id", id)), run(sb.from("payroll_adjustments").select("*").eq("user_id", id).eq("month", monthStart(m))), run(sb.from("payroll").select("*").eq("user_id", id).order("month", { ascending: false }).limit(12))]);
  const s = salaryOf(id, m, recs, adj, paid);
  put(el, h`<div class="head"><div><h1>صفحتي</h1><p>${S.me.job_title || ROLES[S.me.role]}</p></div>${punchBox(day)}</div>
  ${S.me.responsibilities ? h`<section class="box"><h2>مسؤولياتي</h2><p style="white-space:pre-wrap">${S.me.responsibilities}</p></section>` : ""}
  <div class="cols"><section class="box"><h2>العملاء والخدمات المسؤول عنها</h2>${table(["العميل", "الخدمة", "الشهر", "المطلوب"], resp.map((r) => [clientName(r.client_id), serviceName(r.service_id), r.monthly_qty || "—", r.scope]), "لسه متوزعش عليك خدمات.")}</section>
  ${recs.length ? h`<section class="box"><h2>مرتب ${monthName(m)}</h2>${table(["البند", "المبلغ"], [["الأساسي", money(s.base)], ["مكافآت", money(s.bonuses)], ["خصومات", money(s.deductions)], ["سلف", money(s.advances)], [h`<b>الصافي</b>`, h`<b>${money(s.net)}</b> ${tag(s.done ? "اتصرف" : "لسه")}`]])}</section>` : ""}
  <section class="box"><div class="row"><h2>الإجازات</h2><button class="btn small" id="lv">طلب إجازة</button></div>${leaves.length ? h`<ul class="list">${leaves.map((l) => h`<li><span>${l.kind}: ${date(l.start_date)} إلى ${date(l.end_date)}</span>${tag(l.status)}${l.status === "قيد المراجعة" ? h`<button class="link danger" data-lx="${l.id}">سحب</button>` : ""}</li>`)}</ul>` : h`<p class="empty">مفيش طلبات.</p>`}</section>
  <section class="box"><h2>حضوري الشهر ده</h2>${table(["اليوم", "حضور", "انصراف"], att.map((a) => [date(a.day), clock(a.check_in), clock(a.check_out) || "—"]), "مفيش حضور متسجل.")}</section></div>`);
  bindPunch(); el.querySelectorAll("[data-lx]").forEach((b) => (b.onclick = () => act(b, () => remove("leave_requests", b.dataset.lx), "اتسحب الطلب")));
  $("lv").onclick = () => form({ title: "طلب إجازة", submit: "إرسال", fields: [{ k: "kind", l: "النوع", t: "select", req: 1, o: ["اعتيادية", "عارضة", "مرضية", "بدون مرتب"], d: "اعتيادية" }, { k: "start_date", l: "من", t: "date", req: 1 }, { k: "end_date", l: "إلى", t: "date", req: 1 }, { k: "reason", l: "ملاحظة", wide: 1 }], onSave: (v) => { if (v.end_date < v.start_date) throw new Error("تاريخ النهاية قبل البداية"); return save("leave_requests", v); } });
}

// ================= team =================
const ACTS = [["view", "يشوف"], ["create", "يضيف"], ["edit", "يعدّل"], ["delete", "يحذف"]];
const every = (s, skip = []) => Object.fromEntries(Object.keys(MODULES).filter((m) => !skip.includes(m)).map((m) => [m, s]));
// Starting permissions per role: v view, c create, e edit, d delete. Assigned work is always visible.
const PRESET = { owner: {}, co_owner: every("vced"), manager: { ...every("vce", ["finance", "payroll", "services", "team"]), services: "v", team: "v" }, sales: { sales: "vce", clients: "vc" }, accountant: { finance: "vce", clients: "v", payroll: "v" }, designer: { content: "v" }, video_editor: { content: "v" }, employee: {} };
const presetRows = (uid, role) => Object.keys(MODULES).map((module) => { const p = PRESET[role][module] || ""; return { user_id: uid, module, ...Object.fromEntries(ACTS.map(([a]) => ["can_" + a, p.includes(a[0])])) }; });
const setPerms = (rows) => run(sb.from("user_permissions").upsert(rows, { onConflict: "user_id,module" }));
async function admin(body) {
  const { data: { session } } = await sb.auth.getSession();
  let res; try { res = await fetch(SUPABASE_URL + "/functions/v1/team-admin", { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + session?.access_token }, body: JSON.stringify(body) }); } catch (e) { throw new Error(errorText(e)); }
  const out = await res.json().catch(() => ({})); if (!res.ok) throw new Error(out.error || "تعذر تنفيذ الطلب"); return out;
}
const roleOpts = Object.entries(ROLES);
export async function teamPage(el) {
  const own = isOwner(), [people, att, leaves] = await Promise.all([run(sb.from("profiles").select("*").order("created_at")), run(sb.from("attendance").select("*").eq("day", today())), run(sb.from("leave_requests").select("*").gte("end_date", today()).order("start_date"))]);
  put(el, h`<div class="head"><div><h1>الفريق</h1></div>${own ? h`<button class="btn primary" id="add">إضافة موظف</button>` : ""}</div>${table(["الاسم", "الدور", "المسؤوليات", "حضور النهارده", "الحساب", ""], people.map((p) => { const a = att.find((x) => x.user_id === p.id); return [h`<b>${p.full_name || p.username}</b><div class="sm muted"><bdi>${p.username}</bdi></div>`, p.job_title || ROLES[p.role], h`<span class="sm muted" style="white-space:pre-wrap">${p.responsibilities}</span>`, a ? h`${clock(a.check_in)}${a.check_out ? " - " + clock(a.check_out) : ""}` : "—", tag(p.is_active ? "نشط" : "متوقف"), own ? h`<div class="row"><button class="btn small" data-e="${p.id}">تعديل</button>${p.role !== "owner" ? h`<button class="btn small" data-pm="${p.id}">الصلاحيات</button>` : ""}<button class="btn small" data-pw="${p.id}">كلمة المرور</button></div>` : ""]; }))}
  <section class="box" style="margin-top:28px"><h2>الإجازات</h2>${table(["الموظف", "النوع", "من", "إلى", "ملاحظة", "الحالة", ""], leaves.map((l) => [who(l.user_id), l.kind, date(l.start_date), date(l.end_date), l.reason, tag(l.status), l.status === "قيد المراجعة" && can("team", "edit") ? h`<div class="row"><button class="btn small" data-lv="${l.id}" data-st="مقبولة">قبول</button><button class="btn small" data-lv="${l.id}" data-st="مرفوضة">رفض</button></div>` : ""]), "مفيش إجازات جاية.")}</section>`);
  el.querySelectorAll("[data-lv]").forEach((b) => (b.onclick = () => act(b, () => save("leave_requests", { status: b.dataset.st }, b.dataset.lv))));
  if (!own) return;
  const by = (id) => people.find((x) => x.id === id), each = (a, f) => el.querySelectorAll(`[data-${a}]`).forEach((b) => (b.onclick = () => f(by(b.dataset[a]))));
  $("add").onclick = () => form({ title: "إضافة موظف", submit: "إنشاء الحساب", note: "ابعت للموظف اسم المستخدم وكلمة المرور. الصلاحيات بتتحدد حسب الدور، وتقدر تغيرها بعدين.", fields: [{ k: "full_name", l: "الاسم", req: 1 }, { k: "username", l: "اسم المستخدم (إنجليزي)", req: 1, min: 3 }, { k: "password", l: "كلمة المرور (8 حروف على الأقل)", t: "password", req: 1, min: 8 }, { k: "role", l: "الدور", t: "select", req: 1, o: roleOpts, d: "employee" }, { k: "job_title", l: "المسمى الوظيفي", wide: 1 }],
    onSave: async (v) => { const { id } = await admin({ action: "create", ...v }); try { if (v.role !== "owner") await setPerms(presetRows(id, v.role)); } catch { toast("الحساب اتعمل، بس حدد صلاحياته يدوي", true); } await loadRefs(); } });
  each("e", (p) => form({ title: "بيانات " + (p.full_name || p.username), value: p, fields: [{ k: "full_name", l: "الاسم", req: 1 }, { k: "role", l: "الدور", t: "select", req: 1, o: roleOpts }, { k: "job_title", l: "المسمى الوظيفي", wide: 1 }, { k: "responsibilities", l: "المسؤوليات", t: "textarea" }, { k: "is_active", l: "الحساب مفعّل", t: "check" }],
    onSave: async (v) => { await save("profiles", v, p.id); if (v.role !== p.role && v.role !== "owner") await setPerms(presetRows(p.id, v.role)); if (p.id === S.me.id) Object.assign(S.me, v); await loadRefs(); }, note: "تغيير الدور بيرجّع الصلاحيات لافتراضي الدور الجديد." }));
  each("pw", (p) => form({ title: "كلمة مرور جديدة لـ " + (p.full_name || p.username), fields: [{ k: "password", l: "كلمة المرور (8 حروف على الأقل)", t: "password", req: 1, min: 8, wide: 1 }], onSave: (v) => admin({ action: "reset_password", user_id: p.id, ...v }) }));
  each("pm", async (p) => {
    const cur = await run(sb.from("user_permissions").select("*").eq("user_id", p.id));
    openDlg(h`<h2>صلاحيات ${p.full_name}</h2><p class="muted sm">أي موظف بيشوف شغله ومرتبه هو من غير صلاحيات. اللي هنا بيفتح له شغل الباقي.</p><form id="pf"><div class="scroll"><table><thead><tr><th>القسم</th>${ACTS.map((a) => h`<th>${a[1]}</th>`)}</tr></thead><tbody>${Object.entries(MODULES).map(([m, l]) => h`<tr><td>${l}</td>${ACTS.map(([a, t]) => h`<td><input type="checkbox" name="${m}.${a}" aria-label="${l}: ${t}" ${cur.find((x) => x.module === m)?.["can_" + a] ? h`checked` : ""}></td>`)}</tr>`)}</tbody></table></div><div class="actions"><button class="btn primary">حفظ</button><button type="button" class="btn" data-close>إغلاق</button></div></form>`);
    const f = $("pf");
    f.onchange = (e) => { const [m, a] = e.target.name.split("."); if (a !== "view" && e.target.checked) f.elements[m + ".view"].checked = true; if (a === "view" && !e.target.checked) ACTS.forEach(([x]) => (f.elements[m + "." + x].checked = false)); };
    f.onsubmit = async (e) => { e.preventDefault(); try { await setPerms(Object.keys(MODULES).map((m) => ({ user_id: p.id, module: m, ...Object.fromEntries(ACTS.map(([a]) => ["can_" + a, f.elements[m + "." + a].checked])) }))); closeDlg(); toast("اتحفظت الصلاحيات"); } catch (x) { toast(x.message, true); } };
  });
}

// ================= activity log =================
const T = { clients: "عميل", client_contracts: "عقد", invoices: "فاتورة", finances: "حركة مالية", payroll: "صرف مرتب", payroll_adjustments: "مكافأة/خصم/سلفة", employee_records: "بيانات مرتب", profiles: "حساب موظف", user_permissions: "صلاحيات" }, A = { INSERT: "إضافة", UPDATE: "تعديل", DELETE: "حذف" };
export async function logPage(el) {
  const rows = await run(sb.from("activity_log").select("id,at,user_id,action,table_name,label,old_row,new_row").order("id", { ascending: false }).limit(200));
  const diff = (r) => r.action !== "UPDATE" ? "" : Object.keys(r.new_row).filter((k) => JSON.stringify(r.old_row[k]) !== JSON.stringify(r.new_row[k])).map((k) => h`<div><bdi>${k}</bdi>: ${String(r.old_row[k] ?? "—").slice(0, 60)} ← ${String(r.new_row[k] ?? "—").slice(0, 60)}</div>`);
  put(el, h`<div class="head"><div><h1>سجل التعديلات</h1><p>آخر 200 تغيير على الفلوس والعملاء والحسابات</p></div></div>${table(["الوقت", "مين", "العملية", "البيان", "اللي اتغير"], rows.map((r) => [stamp(r.at), who(r.user_id) || "النظام", A[r.action] + " " + (T[r.table_name] || r.table_name), r.table_name === "user_permissions" ? MODULES[r.label] : r.label, h`<span class="sm muted">${diff(r)}</span>`]))}`);
}

// ================= chat + AI assistant =================
let sub = null, aiHistory = [], tab = "chat", room = "general";
export function leaveChat() { if (sub) { sb.removeChannel(sub); sub = null; } }
export async function chatPage(el) {
  const rooms = [["general", "الشات العام"], ...(["owner", "co_owner", "manager"].includes(S.me.role) ? Object.keys(ROLES) : [S.me.role]).map((r) => [r, "قسم " + ROLES[r]])];
  put(el, h`<div class="head" style="margin-bottom:8px"><div><h1>الشات</h1></div>${tab === "chat" ? h`<select id="room" aria-label="الغرفة" style="width:auto">${opts(rooms, room)}</select>` : ""}</div><div class="tabs" role="tablist"><button role="tab" data-t="chat" aria-selected="${tab === "chat"}">شات الموظفين</button><button role="tab" data-t="ai" aria-selected="${tab === "ai"}">مساعد الذكاء الاصطناعي</button></div>
  <div class="chat"><div class="msgs" id="ms" aria-live="polite"></div><form class="send" id="sf"><input id="si" maxlength="2000" autocomplete="off" aria-label="الرسالة" placeholder="${tab === "chat" ? "اكتب رسالة" : "اطلب كابشن، هاشتاجات، فكرة ريل"}" required><button class="btn primary">إرسال</button></form></div>`);
  el.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => { tab = b.dataset.t; refresh(); }));
  const ms = $("ms"), seen = new Set();
  const note = (t) => put(ms, h`<p class="empty">${t}</p>`);
  const bubble = (text, name, mine) => { ms.querySelector(".empty")?.remove(); const d = document.createElement("div"); d.className = "msg" + (mine ? " me" : ""); put(d, h`<small>${name}</small><span>${text}</span>`); ms.append(d); ms.scrollTop = ms.scrollHeight; return d; };
  if (tab === "chat") {
    const add = (m) => { if (!seen.has(m.id)) { seen.add(m.id); bubble(m.body, h`${m.sender_name}، ${stamp(m.created_at)}`, m.user_id === S.me.id); } }, ch = room;
    $("room").onchange = (e) => { room = e.target.value; refresh(); };
    const old = await run(sb.from("messages").select("*").eq("channel", ch).order("id", { ascending: false }).limit(60));
    if (!ms.isConnected) return; if (!old.length) note("مفيش رسائل لسه."); old.reverse().forEach(add);
    leaveChat(); sub = sb.channel("room-" + ch).on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: "channel=eq." + ch }, (p) => add(p.new)).subscribe();
    $("sf").onsubmit = async (e) => { e.preventDefault(); const body = $("si").value.trim(); if (!body) return; $("si").value = ""; try { add(await run(sb.from("messages").insert({ channel: ch, body }).select().single())); } catch (x) { $("si").value = body; toast(x.message, true); } };
  } else {
    if (aiHistory.length) aiHistory.forEach((m) => bubble(m.content, m.role === "user" ? "أنت" : "المساعد", m.role === "user")); else note("اطلب كابشنز وهاشتاجات وأفكار ريلز.");
    $("sf").onsubmit = async (e) => {
      e.preventDefault(); const q = $("si").value.trim(), btn = e.target.querySelector("button"); if (!q) return; $("si").value = ""; btn.disabled = true; bubble(q, "أنت", true); aiHistory.push({ role: "user", content: q }); const wait = bubble("جارٍ التفكير…", "المساعد");
      try { const { data: { session } } = await sb.auth.getSession(); const res = await fetch(SUPABASE_URL + "/functions/v1/ai-support", { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + session.access_token }, body: JSON.stringify({ messages: aiHistory.slice(-20) }) }); const b = await res.json().catch(() => ({})); if (!res.ok || !b.reply) throw 0; wait.lastChild.textContent = b.reply; aiHistory.push({ role: "assistant", content: b.reply }); }
      catch { aiHistory.pop(); wait.lastChild.textContent = "المساعد لسه مش متفعّل على السيرفر."; } finally { btn.disabled = false; }
    };
  }
}
export function resetPeople() { leaveChat(); aiHistory = []; tab = "chat"; room = "general"; }
