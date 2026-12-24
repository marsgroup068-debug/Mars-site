// Shared plumbing: Supabase client, escaping, dates, forms, reference data.
// Public values only (project URL + anon key). No secret keys belong in this file.
export const SUPABASE_URL = "https://uuxppjgozeypgjoxunyu.supabase.co";
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV1eHBwamdvemV5cGdqb3h1bnl1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNjc1MTQsImV4cCI6MjExMTc0MzUxNH0.8Fackjo3HPBGMDyOBUh2v6zMlcsycmV6leBZS5Vb-SE";
export const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
export const $ = (id) => document.getElementById(id);

export const ROLES = { owner: "المالك", co_owner: "شريك المالك", manager: "مدير", designer: "مصمم", video_editor: "محرر فيديو", sales: "مبيعات", accountant: "محاسب", employee: "موظف" };
export const MODULES = { clients: "العملاء", projects: "المشاريع", tasks: "كل التاسكات", content: "المحتوى والتصوير", ads: "الإعلانات", sales: "المبيعات", services: "الخدمات", finance: "المالية", payroll: "المرتبات", team: "الفريق والحضور" };

// ---------- state ----------
export const S = { me: null, perms: {}, team: [], clients: [], services: [] };
export const isOwner = () => S.me?.role === "owner";
export const can = (m, a = "view") => isOwner() || !!S.perms[m]?.["can_" + a];
export async function loadRefs() {
  const [t, c, s] = await Promise.all([run(sb.rpc("team_directory")), run(sb.rpc("client_directory")), run(sb.from("services").select("*").order("sort"))]);
  S.team = t; S.clients = c; S.services = s;
}
const nameIn = (list, key) => (id) => list().find((x) => x.id === id)?.[key] ?? "";
export const who = nameIn(() => S.team, "full_name");
export const clientName = nameIn(() => S.clients, "name");
export const serviceName = nameIn(() => S.services, "name");
export const teamOpts = () => S.team.filter((x) => x.is_active).map((x) => [x.id, x.full_name]);
export const clientOpts = () => S.clients.map((x) => [x.id, x.name]);
export const serviceOpts = (tracked) => S.services.filter((x) => x.is_active && (!tracked || x.tracked_in === tracked)).map((x) => [x.id, x.name]);

// ---------- database ----------
const CODES = { 42501: "مش مسموح لك بالعملية دي", 23503: "مرتبط ببيانات تانية، فمينفعش يتحذف", 23505: "موجود قبل كده", 23514: "قيمة غير صحيحة، راجع البيانات" };
export function errorText(e) {
  const m = e?.message || "";
  if (/[\u0600-\u06FF]/.test(m)) return m;   // raised by our own database rules
  if (CODES[e?.code]) return CODES[e.code];
  if (/fetch|network/i.test(m)) return "مفيش اتصال بالسيرفر. راجع الإنترنت وحاول تاني";
  console.error(e); return "حصل خطأ: " + m;
}
export async function run(q) {
  const { data, error } = await q;
  if (error) throw Object.assign(new Error(errorText(error)), { code: error.code });
  return data;
}
// The API returns 1000 rows at most, so totals must page or they would be silently short.
export async function all(make) {
  const out = [];
  for (let i = 0; ; i += 1000) { const d = await run(make().range(i, i + 999)); out.push(...d); if (d.length < 1000) return out; }
}
export async function save(table, row, id, key = "id") {
  if (!id) return run(sb.from(table).insert(row));
  const d = await run(sb.from(table).update(row).eq(key, id).select(key));
  if (!d.length) throw new Error(CODES[42501]);   // RLS hides the row instead of raising
}
export async function remove(table, id) {
  const d = await run(sb.from(table).delete().eq("id", id).select("id"));
  if (!d.length) throw new Error(CODES[42501]);
}

// ---------- html ----------
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const enc = (v) => v instanceof Html ? v.s : Array.isArray(v) ? v.map(enc).join("") : v == null || v === false ? "" : String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
// Every interpolated value is escaped unless it is itself h`...`.
export const h = (s, ...v) => new Html(s.reduce((a, x, i) => a + enc(v[i - 1]) + x));
export const put = (el, html) => {
  if (el.dataset?.page && !el.isConnected) throw new Error("page left");   // the user navigated away while it was loading
  el.innerHTML = enc(html); return el;
};
export const link = (url) => /^https?:\/\//i.test(url || "") ? h`<a href="${url}" target="_blank" rel="noopener noreferrer">فتح اللينك</a>` : url || "";

let toastTimer;
export function toast(msg, bad) { const t = $("toast"); t.textContent = msg; t.className = "on" + (bad ? " bad" : ""); clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.className = ""), bad ? 6000 : 2600); }

// ---------- dates & numbers (dates are plain YYYY-MM-DD strings, Cairo time) ----------
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
export const thisMonth = () => today().slice(0, 7);
export const addDays = (d, n) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const addMonths = (m, n) => { const x = new Date(m + "-01T00:00:00Z"); x.setUTCMonth(x.getUTCMonth() + n); return x.toISOString().slice(0, 7); };
export const monthStart = (m) => m + "-01";
export const monthEnd = (m) => addDays(monthStart(addMonths(m, 1)), -1);
const fmt = (o) => new Intl.DateTimeFormat("ar-EG-u-nu-latn", { timeZone: "UTC", ...o });
const dF = fmt({ day: "numeric", month: "short" }), dY = fmt({ day: "numeric", month: "short", year: "numeric" }), mF = fmt({ month: "long", year: "numeric" }), mS = fmt({ month: "short" });
export const date = (d) => !d ? "" : (d.slice(0, 4) === today().slice(0, 4) ? dF : dY).format(new Date(d.slice(0, 10) + "T00:00:00Z"));
export const monthName = (m, short) => (short ? mS : mF).format(new Date(m.slice(0, 7) + "-01T00:00:00Z"));
export const clock = (ts) => !ts ? "" : new Intl.DateTimeFormat("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit" }).format(new Date(ts));
export const stamp = (ts) => new Intl.DateTimeFormat("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(ts));
const nF = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
export const n = (v) => nF.format(Number(v) || 0);
export const money = (v) => h`<span class="num"><bdi>${n(v)}</bdi> ج.م</span>`;
export const sum = (list, f) => Math.round(list.reduce((a, x) => a + Number(f(x)), 0) * 100) / 100;   // piastres, no float dust

const TONE = { "مكتملة": "good", "مكتمل": "good", "تم النشر": "good", "نشط": "good", "شغالة": "good", "مدفوع": "good", "مدفوعة": "good", "مقبولة": "good", "تم": "good", "تم التعاقد": "good", "اتصرف": "good",
  "مراجعة": "warn", "تعديلات": "warn", "مستحق": "warn", "قيد المراجعة": "warn", "مدفوعة جزئيًا": "warn", "عالية": "warn", "متوقف": "warn", "متوقفة": "warn", "مؤجل": "warn", "لسه": "warn",
  "عاجلة": "bad", "متأخرة": "bad", "مرفوضة": "bad", "خسارة": "bad", "ملغاة": "bad", "ملغي": "bad", "جاري التنفيذ": "info", "جاري": "info", "جاهز للنشر": "info", "تفاوض": "info", "عرض سعر": "info" };
export const tag = (t) => t ? h`<span class="tag ${TONE[t] || ""}">${t}</span>` : "";
export const opts = (list, val, blank) => h`${blank != null ? h`<option value="">${blank}</option>` : ""}${list.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return h`<option value="${v}" ${v === val ? h`selected` : ""}>${t}</option>`; })}`;
export function table(heads, rows, empty = "مفيش بيانات لسه.") {
  if (!rows.length) return h`<p class="empty">${empty}</p>`;
  return h`<div class="scroll"><table class="stack"><thead><tr>${heads.map((x) => h`<th>${x}</th>`)}</tr></thead><tbody>${rows.map((r) => h`<tr>${r.map((c, i) => h`<td data-l="${heads[i]}">${c}</td>`)}</tr>`)}</tbody></table></div>`;
}

// ---------- dialogs ----------
const dlg = $("dlg");
export const closeDlg = () => dlg.close();
export function openDlg(html) { put(dlg, h`<div class="in">${html}</div>`); if (!dlg.open) dlg.showModal(); return dlg; }
dlg.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) dlg.close(); });
export function confirmDlg(text, yes = "تأكيد") {
  return new Promise((res) => {
    openDlg(h`<h2>${text}</h2><div class="actions"><button class="btn primary" id="yes">${yes}</button><button class="btn" data-close>رجوع</button></div>`);
    let ok = false; $("yes").onclick = () => { ok = true; dlg.close(); };
    dlg.addEventListener("close", () => res(ok), { once: true });
  });
}
function control(f, v) {
  const a = h`id="f-${f.k}" name="${f.k}" ${f.req ? h`required` : ""} ${f.ro ? h`disabled` : ""}`;
  if (f.t === "select") return h`<select ${a}>${opts(v && !f.o.some((o) => (Array.isArray(o) ? o[0] : o) === v) ? [...f.o, [v, f.old?.(v) || "(غير متاح حاليًا)"]] : f.o, v, f.req && v ? null : f.blank ?? "—")}</select>`;
  if (f.t === "textarea") return h`<textarea ${a} maxlength="8000">${v}</textarea>`;
  if (f.t === "check") return h`<input type="checkbox" ${a} ${v ? h`checked` : ""}>`;
  if (f.t === "multi") return h`<div class="checks">${f.o.map((o) => h`<label><input type="checkbox" name="${f.k}" value="${o}" ${v?.includes(o) ? h`checked` : ""} ${f.ro ? h`disabled` : ""}>${o}</label>`)}</div>`;
  if (f.t === "money" || f.t === "int") return h`<input type="number" ${a} min="${f.min ?? 0}" ${f.max ? h`max="${f.max}"` : ""} step="${f.t === "int" ? 1 : 0.01}" inputmode="decimal" value="${v}">`;
  return h`<input type="${f.t || "text"}" ${a} value="${f.t === "time" ? v?.slice(0, 5) : v}" ${f.min ? h`minlength="${f.min}"` : ""} ${f.t === "password" ? h`autocomplete="new-password"` : ""} maxlength="500">`;
}
export function readForm(form, fields) {
  const out = {};
  for (const f of fields) {
    if (f.ro) continue;
    const el = form.elements[f.k];
    if (f.t === "check") out[f.k] = el.checked;
    else if (f.t === "multi") out[f.k] = [...form.querySelectorAll(`[name="${f.k}"]:checked`)].map((x) => x.value);
    else if (f.t === "money" || f.t === "int") out[f.k] = el.value === "" ? 0 : Number(el.value);
    else out[f.k] = (f.t === "password" ? el.value : el.value.trim()) || null;
  }
  return out;
}
// fields: [{k,l,t,o,req,ro,wide}]. onSave gets the values; throwing keeps the dialog open with the message.
export function form({ title, fields, value = {}, onSave, onDelete, submit = "حفظ", extra = "", note }) {
  const editable = fields.some((f) => !f.ro);
  openDlg(h`<h2>${title}</h2>${note ? h`<p class="muted" style="margin-bottom:14px">${note}</p>` : ""}<form id="frm"><div class="fields">${fields.map((f) => h`<div class="${f.wide || f.t === "textarea" || f.t === "multi" ? "wide" : ""}"><label for="f-${f.k}">${f.l}${f.req ? " *" : ""}</label>${control(f, value[f.k] ?? f.d)}</div>`)}</div>
    <p class="error" id="f-err" role="alert" style="margin:10px 0 0"></p>
    <div class="actions">${editable ? h`<button class="btn primary">${submit}</button>` : ""}<button type="button" class="btn" data-close>إغلاق</button><span class="sp"></span>${onDelete ? h`<button type="button" class="link danger" id="f-del">حذف</button>` : ""}</div></form>${extra}`);
  const frm = $("frm"), fail = (e) => ($("f-err").textContent = e.message);
  frm.onsubmit = async (e) => {
    e.preventDefault(); const b = frm.querySelector(".primary"); if (b.disabled) return; b.disabled = true; $("f-err").textContent = "";
    try { const keep = await onSave(readForm(frm, fields)); if (keep !== "keep") { closeDlg(); toast("تم الحفظ"); refresh(); } } catch (x) { fail(x); } finally { b.disabled = false; }
  };
  if (onDelete) { let armed = false; $("f-del").onclick = async (e) => {
    if (!armed) { armed = true; e.target.textContent = "اضغط تاني لتأكيد الحذف"; return; }
    try { await onDelete(); closeDlg(); toast("تم الحذف"); refresh(); } catch (x) { fail(x); } }; }
  return frm;
}
// Runs a button's action once, reports errors, reloads the page.
export async function act(btn, fn, done) {
  if (btn) btn.disabled = true;
  try { const r = await fn(); toast(typeof done === "function" ? done(r) : done || "تم"); refresh(); } catch (e) { toast(e.message, true); if (btn) btn.disabled = false; }
}
let refreshFn = () => {};
export const onRefresh = (f) => (refreshFn = f);
export const refresh = () => refreshFn();

export function csv(name, heads, rows) {
  const cell = (v) => { let s = String(v ?? ""); if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + [heads, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
