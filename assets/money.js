// Finance and payroll.
import { S, sb, $, h, put, can, run, all, save, remove, form, act, refresh, confirmDlg, table, tag, opts, date, today, thisMonth, addMonths, monthStart, monthEnd, monthName, money, n, sum, who, clientName, clientOpts, teamOpts, csv } from "./core.js";

const METHODS = ["كاش", "تحويل بنكي", "إنستاباي", "محفظة إلكترونية", "بطاقة"];
const AD = "ميزانية إعلانات عميل";
const INCOME = ["خدمات", AD, "رأس مال", "أخرى"];
const EXPENSE = ["مرتبات", "فريلانسرز", AD, "إعلانات الشركة", "إيجار ومرافق", "معدات", "اشتراكات وبرامج", "مواصلات وتصوير", "ضرائب ورسوم", "مسحوبات المالك", "أخرى"];
const F = { tab: "overview", month: thisMonth(), pay: thisMonth(), inv: "open" };

export function invoiceState(i) {
  if (i.status === "ملغاة") return "ملغاة";
  if (Number(i.remaining) <= 0) return "مدفوعة";
  if (i.due_date && i.due_date < today()) return "متأخرة";
  return Number(i.paid) > 0 ? "مدفوعة جزئيًا" : "مستحق";
}
export const contractForm = (cid, c) => form({ title: "عقد العميل", value: c || {}, fields: [{ k: "monthly_fee", l: "الاشتراك الشهري (ج.م)", t: "money", d: 0 }, { k: "due_day", l: "يوم الاستحقاق في الشهر", t: "int", min: 1, max: 28, d: 5 }, { k: "start_date", l: "بداية العقد", t: "date" }, { k: "renewal_date", l: "تاريخ التجديد", t: "date" }, { k: "notes", l: "شروط وملاحظات", t: "textarea" }],
  onSave: (v) => c ? save("client_contracts", v, cid, "client_id") : save("client_contracts", { ...v, client_id: cid }) });

function printInvoice(i) {
  put($("print"), h`<h1>Mars Business Solutions</h1><p>فاتورة رقم ${i.number}</p><p>التاريخ: ${date(i.issue_date)}${i.due_date ? h` ، الاستحقاق: ${date(i.due_date)}` : ""}</p><p style="margin:14px 0">العميل: <b>${clientName(i.client_id)}</b></p>
    <table><thead><tr><th>البيان</th><th>القيمة</th></tr></thead><tbody><tr><td>${i.description}</td><td>${money(i.amount)}</td></tr></tbody></table><p class="total">المدفوع: ${money(i.paid)}</p><p class="total">المتبقي: ${money(i.remaining)}</p>`);
  window.print();
}
export function invoiceRows(el, list) {
  const create = (cid) => form({ title: "فاتورة جديدة", value: { client_id: cid }, fields: [{ k: "client_id", l: "العميل", t: "select", req: 1, o: clientOpts() }, { k: "amount", l: "القيمة", t: "money", req: 1, min: 0.01 }, { k: "description", l: "البيان", req: 1, wide: 1 }, { k: "issue_date", l: "التاريخ", t: "date", req: 1, d: today() }, { k: "due_date", l: "الاستحقاق", t: "date" }], onSave: (v) => save("invoices", v) });
  const edit = async (i) => {
    const pays = await run(sb.from("finances").select("*").eq("invoice_id", i.id).order("transaction_date"));
    form({ title: "فاتورة رقم " + i.number, value: i, note: `${clientName(i.client_id)}، المدفوع ${n(i.paid)} والمتبقي ${n(i.remaining)} ج.م`, fields: [{ k: "description", l: "البيان", req: 1, wide: 1 }, { k: "amount", l: "القيمة", t: "money", req: 1, min: 0.01 }, { k: "status", l: "الحالة", t: "select", req: 1, o: ["سارية", "ملغاة"] }, { k: "issue_date", l: "التاريخ", t: "date", req: 1 }, { k: "due_date", l: "الاستحقاق", t: "date" }].map((f) => ({ ...f, ro: !can("finance", "edit") })),
      onSave: (v) => save("invoices", v, i.id), onDelete: can("finance", "delete") && !pays.length ? () => remove("invoices", i.id) : null,
      extra: h`<div class="comments"><h3>الدفعات</h3>${pays.length ? h`<ul class="list">${pays.map((p) => h`<li><span>${date(p.transaction_date)}، ${p.payment_method}</span>${money(p.amount)}${can("finance", "delete") ? h`<button class="link danger" data-pd="${p.id}">حذف</button>` : ""}</li>`)}</ul>` : h`<p class="empty">مفيش دفعات.</p>`}</div>` });
    $("dlg").querySelectorAll("[data-pd]").forEach((b) => (b.onclick = async () => { if (await confirmDlg("تحذف الدفعة دي؟", "حذف")) act(null, () => remove("finances", b.dataset.pd), "اتحذفت الدفعة"); }));
  };
  const pay = (i) => form({ title: "تسجيل دفعة", note: `فاتورة ${i.number}، ${clientName(i.client_id)}. المتبقي ${n(i.remaining)} ج.م`, submit: "تسجيل", value: { amount: i.remaining }, fields: [{ k: "amount", l: "المبلغ المدفوع", t: "money", req: 1, min: 0.01, max: i.remaining }, { k: "payment_method", l: "طريقة الدفع", t: "select", req: 1, o: METHODS, d: "كاش" }, { k: "transaction_date", l: "التاريخ", t: "date", req: 1, d: today() }],
    onSave: (v) => save("finances", { ...v, kind: "إيراد", status: "مدفوع", category: "خدمات", title: "دفعة فاتورة " + i.number, invoice_id: i.id }) });
  put(el, table(["رقم", "العميل", "البيان", "القيمة", "المتبقي", "الاستحقاق", "الحالة", ""], list.map((i) => { const st = invoiceState(i); return [h`<button class="link" data-i="${i.id}">${i.number}</button>`, clientName(i.client_id), i.description, money(i.amount), money(i.remaining), date(i.due_date), tag(st), h`<div class="row">${Number(i.remaining) > 0 && can("finance", "create") ? h`<button class="btn small" data-pay="${i.id}">تسجيل دفعة</button>` : ""}<button class="btn small" data-pr="${i.id}">طباعة</button></div>`]; }), "مفيش فواتير هنا."));
  const by = (id) => list.find((x) => x.id === id);
  el.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => edit(by(b.dataset.i)))); el.querySelectorAll("[data-pay]").forEach((b) => (b.onclick = () => pay(by(b.dataset.pay)))); el.querySelectorAll("[data-pr]").forEach((b) => (b.onclick = () => printInvoice(by(b.dataset.pr))));
  return { create };
}

export const ledger = () => all(() => sb.from("ledger_summary").select("*").order("month").order("kind").order("category").order("payment_method").order("client_id"));
export const totals = (led, m) => { const t = (k) => sum(led.filter((l) => l.in_profit && l.kind === k && l.month.startsWith(m)), (l) => l.total); const i = t("إيراد"), e = t("مصروف"); return { income: i, expense: e, net: Math.round((i - e) * 100) / 100 }; };

// Grouped columns: income vs expense for the last six months.
export function moneyChart(el, led) {
  const data = Array.from({ length: 6 }, (_, i) => { const m = addMonths(thisMonth(), i - 5); return { m, ...totals(led, m) }; });
  put(el, h`<div class="row" style="justify-content:space-between;margin-bottom:8px"><h2>الإيراد والمصروف، آخر 6 شهور</h2><div class="legend"><span><i style="background:var(--in)"></i>إيراد محصّل</span><span><i style="background:var(--out)"></i>مصروف</span></div></div><div class="chart"><svg role="img" aria-label="الإيراد والمصروف لآخر ستة شهور"></svg><div class="tip" hidden></div></div>
    <details class="sm"><summary>الأرقام في جدول</summary>${table(["الشهر", "إيراد", "مصروف", "الصافي"], data.map((d) => [monthName(d.m), money(d.income), money(d.expense), money(d.net)]))}</details>`);
  const svg = el.querySelector("svg"), tip = el.querySelector(".tip");
  const draw = () => {
    const W = svg.clientWidth, H = 220, L = 58, B = 26, T = 10; if (!W) return;
    const raw = Math.max(1, ...data.flatMap((d) => [d.income, d.expense])), p = 10 ** Math.floor(Math.log10(raw / 4)), step = Math.max(1, [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x * 4 >= raw)), top = step * 4;
    const y = (v) => H - B - v / top * (H - B - T), slot = (W - L) / 6, w = Math.min(22, slot / 3.2);
    const lab = (v) => top >= 10000 ? n(v / 1000) + "K" : n(v);
    const bar = (x, v, c) => { if (v <= 0) return ""; const t = y(v), r = Math.min(4, H - B - t); return h`<path fill="var(--${c})" d="M${x},${H - B}V${t + r}Q${x},${t} ${x + r},${t}H${x + w - r}Q${x + w},${t} ${x + w},${t + r}V${H - B}Z"/>`; };
    // Time runs right to left, matching the page.
    put(svg, h`${[0, 1, 2, 3, 4].map((i) => h`<line x1="${L}" x2="${W}" y1="${y(i * step)}" y2="${y(i * step)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(i * step) + 4}" text-anchor="end">${lab(i * step)}</text>`)}${data.map((d, i) => { const c = W - slot * (i + .5); return h`${bar(c + 1, d.income, "in")}${bar(c - w - 1, d.expense, "out")}<text x="${c}" y="${H - 6}" text-anchor="middle">${monthName(d.m, true)}</text><rect x="${c - slot / 2}" y="0" width="${slot}" height="${H}" fill="transparent" data-k="${i}"/>`; })}`);
    svg.querySelectorAll("[data-k]").forEach((r) => { r.onpointerenter = () => { const d = data[r.dataset.k]; put(tip, h`<b>${monthName(d.m)}</b><br>إيراد ${n(d.income)}<br>مصروف ${n(d.expense)}<br>الصافي <bdi>${n(d.net)}</bdi>`); tip.hidden = false; const c = W - slot * (Number(r.dataset.k) + .5); tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, c - tip.offsetWidth / 2)) + "px"; }; r.onpointerleave = () => (tip.hidden = true); });
  };
  const ro = new ResizeObserver(() => el.isConnected ? draw() : ro.disconnect()); ro.observe(svg);
}

function entryForm(kind, x = {}) {
  const k = x.kind || kind, inv = !!x.invoice_id, lock = x.id && !can("finance", "edit");
  form({ title: (x.id ? "تعديل " : "تسجيل ") + k, value: x, note: inv ? "الحركة دي دفعة على فاتورة." : k === "مصروف" ? "مصروف لسه مدفعتوش؟ سجله «مستحق» وهيفضل في قائمة اللي عليك." : "مدفوعات الفواتير بتتسجل من الفاتورة نفسها، مش من هنا.", fields: [{ k: "title", l: "البيان", req: 1, wide: 1 }, { k: "amount", l: "المبلغ", t: "money", req: 1, min: 0.01 }, { k: "category", l: "البند", t: "select", req: 1, o: k === "إيراد" ? INCOME : EXPENSE, d: k === "إيراد" ? "خدمات" : "أخرى" }, { k: "transaction_date", l: "التاريخ", t: "date", req: 1, d: today() }, { k: "payment_method", l: "طريقة الدفع", t: "select", req: 1, o: METHODS, d: "كاش" }, ...(inv ? [] : [{ k: "status", l: "الحالة", t: "select", req: 1, o: ["مدفوع", "مستحق"], d: "مدفوع" }, { k: "client_id", l: "خاص بعميل", t: "select", o: clientOpts() }]), { k: "notes", l: "ملاحظات", t: "textarea" }].map((f) => ({ ...f, ro: lock })),
    onSave: (v) => save("finances", { ...v, kind: k }, x.id), onDelete: x.id && can("finance", "delete") ? () => remove("finances", x.id) : null });
}
export async function financePage(el) {
  const create = can("finance", "create");
  put(el, h`<div class="head"><div><h1>المالية</h1></div><div class="row">${create ? h`<button class="btn" id="ex">تسجيل مصروف</button><button class="btn" id="in">تسجيل إيراد</button>` : ""}</div></div><div class="tabs" role="tablist">${[["overview", "الأرباح والخزنة"], ["invoices", "الفواتير"], ["moves", "الحركات"]].map(([k, l]) => h`<button role="tab" data-t="${k}" aria-selected="${F.tab === k}">${l}</button>`)}</div><div id="body"></div>`);
  el.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => { F.tab = b.dataset.t; refresh(); }));
  if (create) { $("ex").onclick = () => entryForm("مصروف"); $("in").onclick = () => entryForm("إيراد"); }
  const body = $("body"), monthPick = h`<input type="month" id="mo" value="${F.month}" aria-label="الشهر" style="width:auto">`;
  const bindMonth = () => ($("mo").onchange = (e) => { if (e.target.value) { F.month = e.target.value; refresh(); } });
  if (F.tab === "invoices") {
    const list = await all(() => sb.from("invoice_balances").select("*").order("issue_date", { ascending: false }).order("number", { ascending: false }));
    const show = F.inv === "open" ? list.filter((i) => Number(i.remaining) > 0) : list;
    put(body, h`<div class="row" style="margin-bottom:14px"><select id="fi" aria-label="عرض" style="width:auto">${opts([["open", "اللي عليها متبقي"], ["all", "كل الفواتير"]], F.inv)}</select>${create ? h`<button class="btn primary" id="gen">إصدار فواتير ${monthName(thisMonth())}</button><button class="btn" id="ni">فاتورة جديدة</button>` : ""}<span class="muted">إجمالي المتبقي: ${money(sum(list, (i) => i.remaining))}</span></div><div id="inv"></div>`);
    const r = invoiceRows($("inv"), show); $("fi").onchange = (e) => { F.inv = e.target.value; refresh(); };
    if (create) { $("ni").onclick = () => r.create(); $("gen").onclick = (e) => act(e.target, () => run(sb.rpc("generate_invoices", { p_month: monthStart(thisMonth()) })), (k) => k ? `اتعمل ${k} فاتورة` : "مفيش فواتير جديدة. كل العملاء النشطين اللي ليهم عقد فواتيرهم موجودة"); }
  } else if (F.tab === "moves") {
    const rows = await all(() => sb.from("finances").select("*").gte("transaction_date", monthStart(F.month)).lte("transaction_date", monthEnd(F.month)).order("transaction_date", { ascending: false }).order("created_at", { ascending: false }).order("id"));
    const auto = (x) => x.payroll_id || x.adjustment_id;
    put(body, h`<div class="row" style="margin-bottom:14px">${monthPick}<button class="btn" id="csv">تنزيل Excel (CSV)</button></div>${table(["التاريخ", "البيان", "البند", "العميل", "طريقة الدفع", "الحالة", "المبلغ"], rows.map((x) => [date(x.transaction_date), auto(x) ? x.title : h`<button class="link" data-f="${x.id}">${x.title}</button>`, x.category, clientName(x.client_id), x.payment_method, tag(x.status), h`<span class="${x.kind === "إيراد" ? "pos" : ""}">${x.kind === "إيراد" ? "وارد" : "صادر"} ${money(x.amount)}</span>`]), "مفيش حركات في الشهر ده.")}`);
    bindMonth(); body.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => entryForm(null, rows.find((x) => x.id === b.dataset.f))));
    $("csv").onclick = () => csv(`mars-${F.month}.csv`, ["التاريخ", "النوع", "البيان", "البند", "العميل", "طريقة الدفع", "الحالة", "المبلغ"], rows.map((x) => [x.transaction_date, x.kind, x.title, x.category, clientName(x.client_id), x.payment_method, x.status, Number(x.amount)]));
  } else {
    const [led, payable, inv] = await Promise.all([ledger(), all(() => sb.from("finances").select("*").eq("status", "مستحق").eq("kind", "مصروف").order("transaction_date").order("id")), all(() => sb.from("invoice_balances").select("client_id,remaining").gt("remaining", 0).order("id"))]);
    const t = totals(led, F.month), sign = (l) => (l.kind === "إيراد" ? 1 : -1) * l.total, cash = METHODS.map((m) => [m, sum(led.filter((l) => l.payment_method === m), sign)]);
    const trust = sum(led.filter((l) => l.category === AD), sign);
    const group = (kind) => { const g = {}; led.filter((l) => l.in_profit && l.kind === kind && l.month.startsWith(F.month)).forEach((l) => (g[l.category] = (g[l.category] || 0) + Number(l.total))); return Object.entries(g).sort((a, b) => b[1] - a[1]); };
    const other = led.filter((l) => !l.in_profit && l.month.startsWith(F.month));
    put(body, h`<div class="row" style="margin-bottom:14px">${monthPick}</div><div class="stats"><div><span>إيراد محصّل</span><b>${money(t.income)}</b></div><div><span>مصروفات</span><b>${money(t.expense)}</b></div><div><span>صافي الربح</span><b class="${t.net < 0 ? "neg" : "pos"}">${money(t.net)}</b></div><div><span>لينا عند العملاء</span><b>${money(sum(inv, (x) => x.remaining))}</b></div><div><span>علينا ولسه مدفعناهوش</span><b>${money(sum(payable, (x) => x.amount))}</b></div></div>
      <section class="box" id="ch"></section><div class="cols"><section class="box"><h2>قائمة الأرباح والخسائر، ${monthName(F.month)}</h2>${table(["البند", "المبلغ"], [...group("إيراد").map(([k, v]) => ["إيراد: " + k, money(v)]), ...group("مصروف").map(([k, v]) => ["مصروف: " + k, money(v)]), [h`<b>الصافي</b>`, h`<b>${money(t.net)}</b>`]])}
        ${other.length ? h`<p class="sm muted" style="margin-top:10px">حركات مش داخلة في الربح: ${[...new Set(other.map((l) => l.category))].join("، ")}.</p>` : ""}</section>
      <section class="box"><h2>الخزنة دلوقتي</h2>${table(["المكان", "الرصيد"], [...cash.filter((c) => c[1]).map(([k, v]) => [k, money(v)]), [h`<b>الإجمالي</b>`, h`<b>${money(sum(cash, (c) => c[1]))}</b>`]])}${trust ? h`<p class="sm muted" style="margin-top:10px">منهم ${money(trust)} ميزانيات إعلانات تخص العملاء.</p>` : ""}</section>
      ${payable.length ? h`<section class="box"><h2>مصروفات مستحقة</h2><ul class="list">${payable.map((x) => h`<li><button class="link" data-f="${x.id}">${x.title}</button><span class="sm muted">${date(x.transaction_date)}</span>${money(x.amount)}</li>`)}</ul></section>` : ""}</div>`);
    bindMonth(); moneyChart($("ch"), led); body.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => entryForm(null, payable.find((x) => x.id === b.dataset.f))));
  }
}

// ================= payroll =================
export function salaryOf(uid, m, recs, adj, paid) {
  const p = paid.find((x) => x.user_id === uid && x.month.startsWith(m)); if (p) return { ...p, done: true };
  const t = (k) => sum(adj.filter((x) => x.user_id === uid && x.month.startsWith(m) && x.kind === k), (x) => x.amount), base = Number(recs.find((x) => x.user_id === uid)?.base_salary || 0);
  const r = { base, bonuses: t("مكافأة"), deductions: t("خصم"), advances: t("سلفة") }; return { ...r, net: Math.round((base + r.bonuses - r.deductions - r.advances) * 100) / 100 };
}
export async function payrollPage(el) {
  const m = F.pay, first = monthStart(m);
  const [recs, adj, paid] = await Promise.all([run(sb.from("employee_records").select("*")), run(sb.from("payroll_adjustments").select("*").eq("month", first).order("created_at")), run(sb.from("payroll").select("*").eq("month", first))]);
  // Former staff stay visible in months they were paid; the owner shows only once given a salary.
  const people = S.team.filter((p) => paid.some((x) => x.user_id === p.id) || (p.is_active && (p.role !== "owner" || recs.some((r) => r.user_id === p.id))));
  const rows = people.map((p) => ({ p, has: recs.some((r) => r.user_id === p.id), ...salaryOf(p.id, m, recs, adj, paid) })), create = can("payroll", "create");
  put(el, h`<div class="head"><div><h1>المرتبات</h1><p>${monthName(m)}</p></div><div class="row"><input type="month" id="mo" value="${m}" aria-label="الشهر">${create ? h`<button class="btn primary" id="adj">مكافأة / خصم / سلفة</button>` : ""}</div></div>
  <div class="stats"><div><span>المطلوب صرفه</span><b>${money(sum(rows.filter((r) => !r.done && r.has), (r) => r.net))}</b></div><div><span>اتصرف</span><b>${money(sum(rows.filter((r) => r.done), (r) => r.net))}</b></div><div><span>سلف الشهر</span><b>${money(sum(rows, (r) => r.advances))}</b></div></div>
  ${table(["الموظف", "الأساسي", "مكافآت", "خصومات", "سلف", "الصافي", "الحالة", ""], rows.map((r) => [h`<b>${r.p.full_name}</b><div class="sm muted">${r.p.job_title}</div>`, r.has || r.done ? money(r.base) : h`<span class="muted">لسه متحددش</span>`, money(r.bonuses), money(r.deductions), money(r.advances), h`<b>${money(r.net)}</b>`, tag(r.done ? "اتصرف" : "لسه"), h`<div class="row">${!r.done && r.has && create ? h`<button class="btn small" data-pay="${r.p.id}">صرف</button>` : ""}${r.done && can("payroll", "delete") ? h`<button class="btn small" data-undo="${r.id}">إلغاء الصرف</button>` : ""}${can("payroll", r.has ? "edit" : "create") ? h`<button class="btn small" data-rec="${r.p.id}">المرتب الأساسي</button>` : ""}</div>`]), "ضيف الموظفين من صفحة الفريق الأول.")}
  ${adj.length ? h`<section class="box" style="margin-top:28px"><h2>المكافآت والخصومات والسلف</h2>${table(["الموظف", "النوع", "المبلغ", "السبب", ""], adj.map((x) => [who(x.user_id), x.kind, money(x.amount), x.reason, can("payroll", "delete") ? h`<button class="link danger" data-da="${x.id}">حذف</button>` : ""]))}</section>` : ""}`);
  $("mo").onchange = (e) => { if (e.target.value) { F.pay = e.target.value; refresh(); } };
  if ($("adj")) $("adj").onclick = () => form({ title: "مكافأة / خصم / سلفة", note: "السلفة بتتسجل مصروف خارج النهارده، وبتتخصم من مرتب " + monthName(m) + ".", fields: [{ k: "user_id", l: "الموظف", t: "select", req: 1, o: teamOpts() }, { k: "kind", l: "النوع", t: "select", req: 1, o: ["مكافأة", "خصم", "سلفة"] }, { k: "amount", l: "المبلغ", t: "money", req: 1, min: 0.01 }, { k: "reason", l: "السبب" }], onSave: (v) => save("payroll_adjustments", { ...v, month: first }) });
  const each = (a, f) => el.querySelectorAll(`[data-${a}]`).forEach((b) => (b.onclick = () => f(b.dataset[a])));
  each("rec", (id) => { const r = recs.find((x) => x.user_id === id); form({ title: "مرتب " + who(id), value: r || {}, fields: [{ k: "base_salary", l: "المرتب الأساسي الشهري", t: "money", req: 1 }, { k: "hire_date", l: "تاريخ التعيين", t: "date" }, { k: "phone", l: "الموبايل", t: "tel" }, { k: "notes", l: "ملاحظات", t: "textarea" }], onSave: (v) => r ? save("employee_records", v, id, "user_id") : save("employee_records", { ...v, user_id: id }) }); });
  each("pay", (id) => { const r = rows.find((x) => x.p.id === id); form({ title: "صرف مرتب " + r.p.full_name, note: `${monthName(m)}: الصافي ${n(r.net)} ج.م. هيتسجل مصروف في المالية لوحده.`, submit: "تأكيد الصرف", fields: [{ k: "p_method", l: "طريقة الدفع", t: "select", req: 1, o: METHODS, d: "كاش" }, { k: "p_date", l: "تاريخ الصرف", t: "date", req: 1, d: today() }], onSave: (v) => run(sb.rpc("pay_salary", { ...v, p_user: id, p_month: first })) }); });
  each("undo", async (id) => { if (await confirmDlg("تلغي صرف المرتب؟ المصروف هيتشال من المالية.", "إلغاء الصرف")) act(null, () => remove("payroll", id), "اتلغى الصرف"); });
  each("da", async (id) => { if (await confirmDlg("تحذف البند ده؟", "حذف")) act(null, () => remove("payroll_adjustments", id), "اتحذف"); });
}
