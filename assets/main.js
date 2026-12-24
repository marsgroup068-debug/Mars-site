// Login, navigation, routing.
import { S, sb, $, h, put, can, isOwner, run, loadRefs, onRefresh, SUPABASE_URL, SUPABASE_ANON_KEY, ROLES } from "./core.js";
import { tasksPage, contentPage, clientsPage, clientPage, servicesPage, adsPage, salesPage, projectsPage } from "./work.js";
import { financePage, payrollPage } from "./money.js";
import { dashboard, mePage, teamPage, chatPage, logPage, leaveChat, resetPeople } from "./people.js";

const yes = () => true;
const PAGES = {
  home: ["الرئيسية", dashboard, yes], me: ["صفحتي", mePage, yes], tasks: ["التاسكات", tasksPage, yes], content: ["المحتوى والتصوير", contentPage, yes],
  clients: ["العملاء", clientsPage, () => can("clients")], projects: ["المشاريع", projectsPage, () => can("projects")], ads: ["الإعلانات", adsPage, () => can("ads")], sales: ["المبيعات", salesPage, () => can("sales")],
  finance: ["المالية", financePage, () => can("finance")], payroll: ["المرتبات", payrollPage, () => can("payroll")], services: ["الخدمات", servicesPage, () => can("services")],
  team: ["الفريق", teamPage, () => can("team")], chat: ["الشات", chatPage, yes], log: ["سجل التعديلات", logPage, isOwner],
};
let turn = 0;
async function route(focus) {
  if (!S.me) return;
  const [, name = "home", id] = location.hash.split("/"), isClient = name === "client", key = isClient ? "clients" : PAGES[name] ? name : "home";
  const mine = ++turn; leaveChat();
  $("nav").classList.remove("open"); $("menu").setAttribute("aria-expanded", "false");
  put($("nav"), h`<div class="logo">Mars</div>${Object.entries(PAGES).filter(([, p]) => p[2]()).map(([k, p]) => h`<a href="#/${k}" ${k === key ? h`aria-current="page"` : ""}>${p[0]}</a>`)}<div class="me"><b>${S.me.full_name || S.me.username}</b>${ROLES[S.me.role]}<br><button class="link" id="out">تسجيل الخروج</button></div>`);
  $("out").onclick = () => sb.auth.signOut();
  // Each navigation renders into its own element, so a slow page can never overwrite a newer one.
  const el = document.createElement("div"), page = $("page"), y = scrollY;
  el.dataset.page = key; page.replaceChildren(el); put(el, h`<p class="empty">جارٍ التحميل…</p>`);
  try {
    if (!PAGES[key][2]()) { put(el, h`<p class="empty">الصفحة دي مش متاحة لحسابك.</p>`); return; }
    await (isClient ? clientPage(el, id) : PAGES[key][1](el));
    if (mine === turn && !focus) scrollTo(0, y);
    if (focus) page.focus({ preventScroll: true });
  } catch (e) {
    if (mine !== turn) return;
    console.error(e); put(el, h`<p class="empty">${e.message}</p><button class="btn" id="again">حاول تاني</button>`); $("again").onclick = () => route(true);
  }
}
onRefresh(() => route(false));
addEventListener("hashchange", () => { scrollTo(0, 0); route(true); });
$("menu").onclick = () => $("menu").setAttribute("aria-expanded", String($("nav").classList.toggle("open")));

function show(view) { clearTimeout(window.bootTimer); $("boot").hidden = true; $("login-view").hidden = view !== "login"; $("app").hidden = view !== "app"; }
function signedOut() { S.me = null; S.perms = {}; turn++; resetPeople(); $("page").replaceChildren(); $("nav").replaceChildren(); if ($("dlg").open) $("dlg").close(); show("login"); }
async function enter() {
  const { data: { user } } = await sb.auth.getUser(); if (!user) return false;
  const me = await run(sb.from("profiles").select("*").eq("id", user.id).maybeSingle());
  if (!me?.is_active) { await sb.auth.signOut(); return false; }
  const perms = await run(sb.from("user_permissions").select("*").eq("user_id", user.id));
  S.me = me; S.perms = Object.fromEntries(perms.map((p) => [p.module, p])); await loadRefs(); show("app"); route(true); return true;
}
sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_OUT") setTimeout(signedOut); });

const setError = (m) => ($("error").textContent = m || "");
$("toggle").onclick = () => { const on = $("password").type === "password"; $("password").type = on ? "text" : "password"; $("toggle").textContent = on ? "إخفاء" : "إظهار"; $("toggle").setAttribute("aria-pressed", String(on)); };
$("login").onsubmit = async (e) => {
  e.preventDefault(); setError(""); const username = $("username").value.trim(), password = $("password").value, b = $("submit");
  if (!username || !password) return setError("أدخل اسم المستخدم وكلمة المرور.");
  b.disabled = true; b.textContent = "جارٍ الدخول…";
  try {
    const res = await fetch(SUPABASE_URL + "/functions/v1/clever-handler", { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY }, body: JSON.stringify({ username, password }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.access_token) return setError(body.error || "تعذر تسجيل الدخول. حاول مرة أخرى.");
    const { error } = await sb.auth.setSession({ access_token: body.access_token, refresh_token: body.refresh_token });
    if (error) return setError("تعذر بدء الجلسة. حاول مرة أخرى.");
    if (await enter()) $("password").value = ""; else setError("الحساب غير مفعّل. تواصل مع المالك.");
  } catch (x) { console.error(x); setError("تعذر الاتصال بالخادم. تحقق من الإنترنت وحاول مرة أخرى."); } finally { b.disabled = false; b.textContent = "دخول"; }
};
const slow = new Promise((_, no) => setTimeout(() => no(new Error("السيرفر اتأخر في الرد. حاول تسجل الدخول تاني.")), 9000));
Promise.race([sb.auth.getSession().then(({ data }) => !!data.session && enter()), slow])
  .then((ok) => { if (!ok) show("login"); }).catch((x) => { if (!S.me) { show("login"); setError(x.message); } });
