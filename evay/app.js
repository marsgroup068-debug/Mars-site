{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const find = id => PRODUCTS.find(p => p.id === id);
const pickSaved = (k, list, d) => { const v = load(k, d); return Object.hasOwn(list, v) ? v : d; };
let rates = RATES;
let lang = pickSaved("evay-lang", LANGS, "ar"), cur = pickSaved("evay-cur", RATES.egp, "EGP");
const saved = load("evay-bag", []);
let bag = (Array.isArray(saved) ? saved : []).filter(i => i && find(i.id)?.colors.includes(i.color) && STORE.sizes.includes(i.size) && Number.isInteger(i.qty) && i.qty > 0 && i.qty < 100);
let filter = { cat: "", q: "", size: "", color: "", sort: "" };
let mix = { a: "laila", b: "yara", color: "black", size: 0 };
let pick = {}, spot = 0, current = "";
const shown = {};                       // colour chosen on each card
const t = (k, l = lang) => LANGS[l][k] ?? LANGS.en[k];
const rtl = () => !!LANGS[lang]._rtl;
const sep = (l = lang) => /ar|fa|ur/.test(l) ? "، " : /zh|ja/.test(l) ? "、" : ", ";
const colorOf = (c, l) => t(c, l);
const TYPE = { suits: "suit", blazers: "blazer", trousers: "trouser" }, CUT = { blazer: "single", double: "double", crop: "crop" };
const nameOf = (p, l = lang) => {
  if (p.title?.[l]) return p.title[l];
  const n = p.name[/ar|fa|ur/.test(l) ? 0 : 1], k = t(TYPE[p.cat], l);
  return /en|tr|hi|zh|ja|ko/.test(l) ? `${n} ${k}` : `${k[0].toLocaleUpperCase(l)}${k.slice(1)} ${n}`;
};
const descOf = p => p.text?.[lang] ?? [p.draw.top && t(CUT[p.draw.top]), p.draw.bottom && t(p.draw.bottom)].filter(Boolean).join(" + ");
// Prices are kept in Egyptian pounds and converted for display.
const price = (egp, c = cur, l = lang) => {
  const n = egp * (c === "EGP" ? 1 : rates.egp[c]), o = { style: "currency", currency: c, numberingSystem: "latn" };
  if (n >= 100) o.maximumFractionDigits = o.minimumFractionDigits = 0;
  try { return new Intl.NumberFormat(l, o).format(n); } catch { return `${Math.round(n)} ${c}`; }
};
const money = egp => `<bdi>${price(egp)}</bdi>`;
const cost = p => p.was ? `<span class="now">${money(p.price)}</span> <s>${money(p.was)}</s>` : money(p.price);
const gone = p => STORE.sizes.every(s => p.out?.includes(s));
const shot = (p, color) => p.photos?.length && color === p.colors[0] ? `<img src="${p.photos[0]}" alt="${nameOf(p)}" loading="lazy">` : garment.svg(p.draw, COLORS[color], `${nameOf(p)}${sep()}${colorOf(color)}`);
const swatches = (list, on, attr) => `<div class="sw">${list.map(c => `<button type="button" ${attr}="${c}" aria-pressed="${c === on}" aria-label="${colorOf(c)}" title="${colorOf(c)}"><i style="background:${COLORS[c]}"></i></button>`).join("")}</div>`;
const sizes = (on, attr, out = []) => `<div class="pick">${STORE.sizes.map(s => `<button type="button" ${attr}="${s}" aria-pressed="${s === on}" ${out.includes(s) ? `disabled aria-label="${s}, ${t("soldOut")}"` : ""}>${s}</button>`).join("")}</div>`;
const card = p => { const c = shown[p.id] || p.colors[0]; return `<article class="card" data-card="${p.id}"><a href="#p-${p.id}"><div class="shot">${shot(p, c)}${gone(p) || p.was || p.isNew ? `<span class="tag">${t(gone(p) ? "soldOut" : p.was ? "sale" : "isNew")}</span>` : ""}</div><h3>${nameOf(p)}</h3><p class="price">${cost(p)}</p></a>${swatches(p.colors, c, "data-cc")}</article>`; };

const heroArt = () => `<svg viewBox="8 14 484 536" aria-hidden="true"><g transform="translate(222 0)">${garment.figure({ top: "double", bottom: "wide" }, COLORS.ivory)}</g><g transform="translate(-14 0)">${garment.figure({ top: "blazer", bottom: "straight" }, COLORS.burgundy)}</g></svg>`;

const views = {
  home: () => `<section class="dark band hero"><div><h1>${t("h1")}</h1><p>${t("hp")}</p><div class="row"><a class="btn" href="#suits">${t("shopS")}</a><a class="btn line" href="#mix">${t("mix")}</a></div></div><div class="pic frame">${heroArt()}</div></section>
  <div class="ticker" aria-hidden="true"><div>${"<span>EVAY. ALWAYS SUITS.</span><span>WOMEN FORMAL WEAR</span>".repeat(10)}</div></div>
  <section class="band"><div class="top"><h2>${t("fresh")}</h2><div class="arrows">${arrow(-1)}${arrow(1)}</div></div><div class="rail" id="lead"><a class="lead" href="#shop">${garment.svg({ top: "double", bottom: "wide" }, COLORS.ivory)}<b>${t("lead")}</b><span>${t("seeAll")}</span></a>${PRODUCTS.filter(p => p.isNew).map(card).join("")}</div><div class="track"><i></i></div><p class="mid"><a class="btn" href="#shop">${t("all")}</a></p></section>
  <section class="band" id="spot" style="padding-top:0">${spotlight()}</section>
  <section class="band" style="padding-block:0"><div class="top"><h2>${t("collT")}</h2></div><div class="rail big">${[["suits", "black", "#d9d4cc"], ["blazers", "ivory", "#7b1831"], ["trousers", "navy", "#cfd3da"]].map(([id, k, bg]) => `<a class="coll" style="background:${bg}" href="#${id}">${garment.svg(PRODUCTS.find(p => p.cat === id).draw, COLORS[k])}<b>${t(id)}</b></a>`).join("")}</div></section>
  ${rail(t("blazers"), "blazers", PRODUCTS.filter(p => p.cat === "blazers"))}
  <section class="edit" style="margin-top:clamp(36px,5vw,72px)">${garment.svg({ top: "double" }, COLORS.camel, "", "40 24 220 230")}<div><h2>${t("edT")}</h2><p>${t("edP")}</p><a class="btn" href="#blazers">${t("seeAll")}</a></div></section>
  ${STORE.stores.length ? `<section class="band" style="padding-bottom:0"><div class="band stores"><h2>${t("storesT")}</h2><ul>${STORE.stores.map(x => `<li>${x[lang] || x.en || x.ar} ${x.map ? `<a href="${x.map}">${t("map")}</a>` : ""}</li>`).join("")}</ul></div></section>` : ""}
  ${block("suits")}
  <section class="dark band" id="mixer">${mixer()}</section>
  ${block("trousers")}`,
  shop: () => `<section class="band"><div class="top"><h1>${filter.cat ? t(filter.cat) : t("all")}</h1><p class="note" id="count" role="status"></p></div>
  <div class="filters"><label>${t("search")}<input id="f-q" type="search"></label>
  <label>${t("size")}<select id="f-size"><option value="">${t("anyS")}</option>${STORE.sizes.map(s => `<option>${s}</option>`).join("")}</select></label>
  <label>${t("color")}<select id="f-color"><option value="">${t("anyC")}</option>${Object.keys(COLORS).map(k => `<option value="${k}">${colorOf(k)}</option>`).join("")}</select></label>
  <label>${t("sort")}<select id="f-sort"><option value="">${t("feat")}</option><option value="low">${t("low")}</option><option value="high">${t("high")}</option></select></label></div>
  <p class="note" style="margin-bottom:22px" ${STORE.sample ? "" : "hidden"}>${t("sample")}</p><div id="list"></div></section>`,
  product: p => { const c = pick.color; return `<section class="band"><a class="back" href="#shop">${t("all")}</a><div class="prod">${gallery(p, c)}<div><h1>${nameOf(p)}</h1><p class="price">${cost(p)}</p>
  <fieldset><legend>${t("color")}: ${colorOf(c)}</legend>${swatches(p.colors, c, "data-pc")}</fieldset><fieldset><legend>${t("size")}</legend>${sizes(pick.size, "data-ps", p.out)}</fieldset>
  <div class="buy"><div class="row"><button class="btn" id="add" style="flex:1">${t("add")}</button><button class="btn line" id="buy" style="flex:1">${t("buyNow")}</button></div><p class="msg" id="msg" role="status"></p></div>${fold(t("desc"), descOf(p), true)}${fold(t("care"), t("careP"))}${fold(t("policy"), STORE.policy[lang] || STORE.policy.en || STORE.policy.ar)}${fold(t("sizes"), `<p>${t("sizeP")}</p>${views.table()}`)}</div></div></section>
  <section class="band" style="padding-top:0"><div class="top"><h2>${t("related")}</h2></div><div class="grid">${PRODUCTS.filter(x => x.cat !== p.cat && x.cat !== "suits" && x.colors.some(k => p.colors.includes(k))).slice(0, 4).map(card).join("")}</div></section>`; },
  sizes: () => `<section class="band two"><div><h1>${t("sizes")}</h1><p>${t("sizeP")}</p><p ${STORE.sample ? "" : "hidden"}>${t("sample")}</p></div>${views.table()}</section>`,
  table: () => `<table><thead><tr><th>${t("size")}</th><th>${t("bust")}</th><th>${t("waist")}</th><th>${t("hip")}</th></tr></thead><tbody>${STORE.sizes.map((s, i) => `<tr><td><b>${s}</b></td><td>${84 + i * 4}</td><td>${66 + i * 4}</td><td>${92 + i * 4}</td></tr>`).join("")}</tbody></table>`,
  about: () => `<section class="dark band hero"><div><h1>${t("about")}</h1><p>${t("aboutP")}</p><div class="row"><a class="btn" href="#shop">${t("all")}</a></div></div><div class="pic" style="padding:0"><svg viewBox="104 78 628 270" style="height:auto"><use href="#full"/></svg></div></section>`,
};

const rail = (title, id, list) => `<section class="band" style="padding-bottom:0"><div class="top"><h2>${title}</h2><div class="arrows">${arrow(-1)}${arrow(1)}</div></div><div class="rail">${list.map(card).join("")}</div><p style="margin-top:18px"><a href="#${id}">${t("seeAll")}</a></p></section>`;
const arrow = n => `<button data-go="${n}" aria-label="${t(n < 0 ? "prev" : "next")}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${n < 0 ? "M15 5L8 12L15 19" : "M9 5L16 12L9 19"}"/></svg></button>`;
const block = id => `<section class="band"><div class="top"><h2>${t(id)}</h2><a href="#${id}">${t("seeAll")}</a></div><div class="grid">${PRODUCTS.filter(p => p.cat === id).slice(0, 4).map(card).join("")}</div></section>`;
function spotlight() {
  const p = find(STORE.featured), c = p.colors[0];
  return `<div class="spot"><a class="shot frame" href="#p-${p.id}">${shot(p, c)}</a><div><p>${t("spot")}</p><h2>${nameOf(p)}</h2><p class="price" style="font-size:22px;margin:8px 0">${cost(p)}</p><p>${descOf(p)}</p><fieldset><legend>${t("size")}</legend>${sizes(spot, "data-ss", p.out)}</fieldset><div class="buy"><button class="btn" id="spotBuy">${t("add")}</button><p class="msg" id="spotMsg" role="status"></p></div></div></div>`;
}
function gallery(p, c) {
  const pics = p.photos?.length && c === p.colors[0] ? p.photos.map((x, i) => `<img src="${x}" alt="${nameOf(p)}, ${t("picture")} ${i + 1}">`)
    : [shot(p, c), ...(p.draw.top ? ["70 30 160 200"] : ["85 44 130 160"]).map(v => garment.svg(p.draw, COLORS[c], `${nameOf(p)}, ${t("picture")} 2`, v))];
  return `<div class="gal"><div class="slides">${pics.map((x, i) => `<div class="shot ${i ? "" : "frame"}">${x}</div>`).join("")}</div><div class="dots">${pics.map((x, i) => `<button data-dot="${i}" aria-label="${t("picture")} ${i + 1}" ${i ? "" : "aria-current=true"}><i></i></button>`).join("")}</div></div>`;
}
const fold = (title, body, open) => body ? `<details ${open ? "open" : ""}><summary>${title}</summary><div>${body}</div></details>` : "";
const over = () => $("header").classList.toggle("over", current === "home" && scrollY < 40);
function addPick() {
  if (!pick.size) { $("#msg").textContent = t("pickSize"); $("#main [data-ps]").scrollIntoView({ block: "center" }); return false; }
  put(pick.id, pick.color, pick.size); return true;
}
let eye;
function watch(p) {                     // progress bar, gallery dots and the fixed buy bar
  eye?.disconnect();
  const r = $("#lead"), i = $(".track i");
  if (r) r.onscroll = () => i.style.marginInlineStart = 80 * Math.abs(r.scrollLeft) / Math.max(1, r.scrollWidth - r.clientWidth) + "%";
  if (!p) return;
  const s = $(".slides");
  s.onscroll = () => { const n = Math.round(Math.abs(s.scrollLeft) / s.clientWidth); $$(".dots button").forEach((b, i) => i === n ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")); };
  $("#bar").innerHTML = `<div class="shot">${shot(p, pick.color)}</div><div><h3>${nameOf(p)}</h3><p class="price">${cost(p)}</p></div><button class="btn">${t("add")}</button>`;
  eye = new IntersectionObserver(([e]) => $("#bar").hidden = e.isIntersecting || e.boundingClientRect.top > 0);
  eye.observe($("#add"));
}

function mixer() {
  const a = find(mix.a), b = find(mix.b);
  const both = a.colors.filter(c => b.colors.includes(c));
  if (!both.includes(mix.color)) mix.color = both[0];
  const out = [...(a.out || []), ...(b.out || [])];
  if (out.includes(mix.size)) mix.size = 0;
  const opt = (cats, on, attr) => `<div class="pick">${PRODUCTS.filter(p => cats.includes(p.cat)).map(p => `<button type="button" ${attr}="${p.id}" aria-pressed="${p.id === on}">${nameOf(p)}</button>`).join("")}</div>`;
  return `<div class="build"><div class="stage frame">${garment.svg({ top: a.draw.top, bottom: b.draw.bottom }, COLORS[mix.color], `${nameOf(a)} + ${nameOf(b)}${sep()}${colorOf(mix.color)}`)}</div><div><h2>${t("mix")}</h2><p style="margin-top:12px;color:#cfccc8">${t("mixP")}</p>
  <fieldset><legend>${t("blazers")}</legend>${opt(["blazers"], a.id, "data-ma")}</fieldset><fieldset><legend>${t("trousers")}</legend>${opt(["trousers"], b.id, "data-mb")}</fieldset>
  <fieldset><legend>${t("color")}: ${colorOf(mix.color)}</legend>${swatches(both, mix.color, "data-mc")}</fieldset><fieldset><legend>${t("size")}</legend>${sizes(mix.size, "data-ms", out)}</fieldset>
  <div class="sum"><b class="price">${money(a.price + b.price)}</b><button class="btn" id="addSet">${t("addSet")}</button></div><p class="msg" id="mixMsg" role="status" style="color:#fff"></p></div></div>`;
}

function list() {
  const q = filter.q.trim().toLowerCase();
  let r = PRODUCTS.filter(p => (!filter.cat || p.cat === filter.cat) && (!filter.color || p.colors.includes(filter.color)) && (!filter.size || (p.sizes || STORE.sizes).includes(+filter.size)) && (!q || [...p.name, nameOf(p), nameOf(p, "en"), nameOf(p, "ar")].join(" ").toLowerCase().includes(q)));
  if (filter.sort) r = [...r].sort((a, b) => filter.sort === "low" ? a.price - b.price : b.price - a.price);
  if (filter.color) for (const p of r) shown[p.id] = filter.color;
  $("#count").textContent = `${t("pieces")}: ${r.length}`;
  $("#list").innerHTML = r.length ? `<div class="grid">${r.map(card).join("")}</div>` : `<div class="empty"><p>${t("none")}</p><button class="btn" id="clear">${t("clear")}</button></div>`;
}
const redraw = (el, html) => {          // keep keyboard focus on the control just used
  const a = document.activeElement, at = a && el.contains(a) && [...a.attributes].find(x => x.name.startsWith("data-"));
  el.innerHTML = html;
  if (at) el.querySelector(`[${at.name}="${at.value}"]`)?.focus();
};

function route(keep) {
  const h = location.hash.slice(1) || "home", p = h.startsWith("p-") && find(h.slice(2));
  const m = $("#main");
  if (p) { if (pick.id !== p.id) pick = { id: p.id, color: shown[p.id] || p.colors[0], size: 0 }; m.innerHTML = views.product(p); }
  else if (h === "shop" || CATEGORIES.includes(h)) {
    filter.cat = h === "shop" ? "" : h; m.innerHTML = views.shop();
    for (const k of ["q", "size", "color", "sort"]) $("#f-" + k).value = filter[k];
    list();
  }
  else if (h === "size-guide") m.innerHTML = views.sizes();
  else if (h === "about") m.innerHTML = views.about();
  else if (h.startsWith("p-")) m.innerHTML = `<section class="band empty"><h1>${t("missing")}</h1><a class="btn" href="#shop">${t("all")}</a></section>`;
  else m.innerHTML = views.home();
  $$("#nav a").forEach(a => a.hash === "#" + h ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  current = h; $("#bar").hidden = true; watch(p); over();
  if (!keep) h === "mix" ? $("#mixer").scrollIntoView() : scrollTo(0, 0);
}

function chrome() {
  document.documentElement.lang = lang; document.documentElement.dir = rtl() ? "rtl" : "ltr";
  $$("[data-t]").forEach(e => e.textContent = t(e.dataset.t));
  $$("[data-l]").forEach(e => e.setAttribute("aria-label", t(e.dataset.l)));
  $("#lang").textContent = `${lang.toUpperCase()} · ${cur}`;
  $("#lang").setAttribute("aria-label", `${t("language")}: ${LANGS[lang]._name}, ${t("currency")}: ${cur}`);
  const names = new Intl.DisplayNames([lang, "en"], { type: "currency" }), first = ["EGP", "SAR", "AED", "KWD", "QAR", "USD", "EUR", "GBP"];
  $("#l-lang").innerHTML = Object.entries(LANGS).map(([k, l]) => `<option value="${k}" lang="${k}">${l._name}</option>`).join("");
  const opt = c => `<option value="${c}">${c} · ${names.of(c)}</option>`;
  $("#l-cur").innerHTML = first.map(opt).join("") + "<hr>" + Object.keys(RATES.egp).filter(c => !first.includes(c)).map(opt).join("");
  $("#l-lang").value = lang; $("#l-cur").value = cur;
  $("#rate").textContent = `${t("rateNote")} ${rates.date}`;
  $("#convert").hidden = cur === "EGP"; $("#convert").textContent = `${t("rateNote")} ${rates.date}`;
  const links = CATEGORIES.map(c => [c, t(c)]);
  $("#nav").innerHTML = [["shop", t("all")], ...links].map(([h, x]) => `<a href="#${h}">${x}</a>`).join("");
  $("#fcats").innerHTML = links.map(([h, x]) => `<li><a href="#${h}">${x}</a></li>`).join("");
  $("#sample").hidden = !STORE.sample; $("#wa").hidden = !STORE.whatsapp;
  $("#fb").href = $("#fbGo").href = STORE.facebook;
  drawBag();
}

const total = () => bag.reduce((s, i) => s + find(i.id).price * i.qty, 0);
function drawBag() {
  save("evay-bag", bag);
  $("#bagN").textContent = bag.reduce((s, i) => s + i.qty, 0);
  $("#has").hidden = !bag.length; $("#tot").innerHTML = money(total()) + (cur === "EGP" ? "" : `<small><bdi>${price(total(), "EGP")}</bdi></small>`);
  redraw($("#items"), bag.map((i, n) => { const p = find(i.id); return `<div class="item"><div class="shot">${shot(p, i.color)}</div><div><h3>${nameOf(p)}</h3><p class="note">${colorOf(i.color)}${sep()}${t("size")} ${i.size}</p><div class="qty"><button data-minus="${n}" aria-label="${t("less")}">−</button><b>${i.qty}</b><button data-plus="${n}" aria-label="${t("more")}">+</button></div></div><span class="price">${money(p.price * i.qty)}</span></div>`; }).join("") || `<div class="empty"><p>${t("empty")}</p><button class="btn" id="startShop">${t("all")}</button></div>`);
}
function put(id, color, size) {
  const i = bag.find(i => i.id === id && i.color === color && i.size === size);
  i ? i.qty = Math.min(99, i.qty + 1) : bag.push({ id, color, size, qty: 1 });
  drawBag();
}
const step = n => { [1, 2, 3].forEach(i => $("#s" + i).hidden = i !== n); $("#copied").textContent = ""; };
const openBag = () => { step(1); if (!$("#bag").open) $("#bag").showModal(); };
// EVAY reads the order, so it is written in Arabic or English whatever the shopper's language, and in Egyptian pounds.
function orderText() {
  const l = lang === "ar" ? "ar" : "en", v = id => $("#c-" + id).value.trim(), egp = n => price(n, "EGP", l);
  return [l === "ar" ? "طلب جديد من موقع EVAY" : "New order from the EVAY website", "",
    ...bag.map(i => { const p = find(i.id); return `${i.qty} × ${nameOf(p, l)}${sep(l)}${colorOf(i.color, l)}${sep(l)}${t("size", l)} ${i.size}: ${egp(p.price * i.qty)}`; }),
    `${t("total", l)}: ${egp(total())}${cur === "EGP" ? "" : ` (≈ ${price(total(), cur, l)})`}`, "",
    ...["name", "phone", "country", "city", "address"].map(k => `${t(k, l)}: ${v(k)}`), ...(v("notes") ? [`${t("notes", l)}: ${v("notes")}`] : [])].join("\n");
}

$("#main").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.cc) { const c = b.closest(".card"), id = c.dataset.card; shown[id] = d.cc; const w = document.createElement("div"); w.innerHTML = card(find(id)); c.replaceWith(w.firstChild); $(`[data-card="${id}"] [data-cc="${d.cc}"]`).focus(); return; }
  if (d.pc || d.ps) {
    d.pc ? pick.color = d.pc : pick.size = +d.ps;
    const p = find(pick.id), at = $(".slides").scrollLeft, open = $$("#main details").map(x => x.open);
    redraw($("#main"), views.product(p)); $(".slides").scrollLeft = at; $$("#main details").forEach((x, i) => x.open = open[i]); watch(p); return;
  }
  if (d.ss) { spot = +d.ss; redraw($("#spot"), spotlight()); return; }
  if (d.go) { const r = b.closest("section").querySelector(".rail"); r.scrollBy({ left: +d.go * (rtl() ? -1 : 1) * r.clientWidth * .8, behavior: "smooth" }); return; }
  if (d.dot) { $(".slides").children[+d.dot].scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" }); return; }
  if (b.id === "spotBuy") { if (!spot) return void ($("#spotMsg").textContent = t("pickSize")); put(STORE.featured, find(STORE.featured).colors[0], spot); openBag(); }
  if (b.id === "buy") { if (addPick()) { openBag(); step(2); } }
  if (d.ma || d.mb || d.mc || d.ms) { if (d.ma) mix.a = d.ma; if (d.mb) mix.b = d.mb; if (d.mc) mix.color = d.mc; if (d.ms) mix.size = +d.ms; redraw($("#mixer"), mixer()); return; }
  if (b.id === "clear") { filter = { ...filter, q: "", size: "", color: "" }; route(true); }
  if (b.id === "add" && addPick()) openBag();
  if (b.id === "addSet") { if (!mix.size) return void ($("#mixMsg").textContent = t("pickSize")); put(mix.a, mix.color, mix.size); put(mix.b, mix.color, mix.size); openBag(); }
});
$("#main").addEventListener("input", e => { const k = e.target.id.slice(2); if (e.target.id.startsWith("f-")) { filter[k] = e.target.value; list(); } });
$("#items").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.id === "startShop") { $("#bag").close(); location.hash = "shop"; return; }
  const n = +(b.dataset.plus ?? b.dataset.minus), i = bag[n];
  i.qty += b.dataset.plus ? 1 : -1; if (i.qty > 99) i.qty = 99; if (!i.qty) bag.splice(n, 1);
  drawBag();
});
$("#bar").addEventListener("click", e => { if (e.target.closest("button") && addPick()) openBag(); });
$("#menuBtn").onclick = () => $("#menu").showModal();
$("#menuX").onclick = () => $("#menu").close();
$("#menu").addEventListener("click", e => (e.target === e.currentTarget || e.target.closest("a")) && e.currentTarget.close());
$("#findBtn").onclick = () => { if (location.hash !== "#shop") { history.pushState(null, "", "#shop"); route(); } $("#f-q").focus(); };
addEventListener("scroll", over, { passive: true });
$("#bagBtn").onclick = openBag;
$("#close").onclick = () => $("#bag").close();
$("#bag").addEventListener("click", e => e.target === e.currentTarget && e.currentTarget.close());
$("#toForm").onclick = () => step(2);
$("#back1").onclick = () => step(1);
$("#back2").onclick = () => step(2);
$("#order").addEventListener("submit", e => { e.preventDefault(); const x = orderText(); $("#orderText").value = x; if (STORE.whatsapp) $("#wa").href = `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(x)}`; step(3); });
$("#copy").onclick = async () => { try { await navigator.clipboard.writeText($("#orderText").value); $("#copied").textContent = t("copied"); } catch { $("#orderText").select(); $("#copied").textContent = t("copyNo"); } };
const refresh = () => { chrome(); route(true); };
$("#lang").onclick = () => $("#loc").showModal();
$("#locX").onclick = () => $("#loc").close();
$("#loc").addEventListener("click", e => e.target === e.currentTarget && e.currentTarget.close());
$("#l-lang").onchange = e => { lang = e.target.value; save("evay-lang", lang); refresh(); };
$("#l-cur").onchange = e => { cur = e.target.value; save("evay-cur", cur); refresh(); };
// Today's rates, where the page is allowed to load them. rates.js is the backup.
fetch("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/egp.min.json").then(r => r.ok ? r.json() : Promise.reject()).then(d => {
  if (!/^\d{4}-\d\d-\d\d$/.test(d.date) || d.date <= RATES.date) return;
  const egp = { ...RATES.egp };
  for (const c in egp) { const n = d.egp[c.toLowerCase()]; if (n > 0) egp[c] = n; }
  rates = { date: d.date, egp }; if (cur !== "EGP") refresh();
}).catch(() => {});
addEventListener("hashchange", () => route());
chrome(); route();
}
