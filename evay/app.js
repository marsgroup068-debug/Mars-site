{
const T = {
  ar: { menu: "القائمة", sale: "خصم", soldOut: "نفد", buyNow: "اشتري الآن", spot: "القطعة المميزة", collT: "تسوقي حسب المجموعة", lead: "كوليكشن EVAY الجديد", edT: "المعطف يكمّل البدلة", edP: "قصّة طويلة بصفين زراير، فوق أي طقم في الكوليكشن.", desc: "الوصف", care: "العناية بالقطعة", policy: "التوصيل والاستبدال والاسترجاع", storesT: "فروعنا", map: "الاتجاهات", prev: "السابق", next: "التالي", view: n => `صورة ${n}`, details: "التفاصيل", bag: "الشنطة", all: "كل المنتجات", close: "إغلاق", total: "الإجمالي", checkout: "إتمام الطلب", name: "الاسم", phone: "رقم الموبايل", city: "المحافظة", address: "العنوان بالتفصيل", notes: "ملاحظات (اختياري)", review: "مراجعة الطلب", backBag: "رجوع للشنطة", edit: "تعديل البيانات", copy: "نسخ الطلب", wa: "إرسال على واتساب", fbGo: "فتح صفحة EVAY على فيسبوك", copied: "الطلب اتنسخ. ابعتيه في رسالة لصفحة EVAY.", copyNo: "النسخ مش متاح هنا. حددي النص وانسخيه.",
    sendHow: "ده ملخص طلبك، ولسه متبعتش. انسخيه وابعتيه لـ EVAY عشان يتأكد.", sizes: "دليل المقاسات", about: "عن EVAY", fb: "EVAY على فيسبوك", sample: "المنتجات والأسعار والمقاسات المعروضة عينات لحد ما تتبدل ببيانات EVAY.",
    h1: "بدلتك جاهزة لكل يوم مهم", hp: "فورمال حريمي: بدل كاملة وقطع منفصلة تتلبس مع بعض، من الاجتماع لحد المناسبة.", shopS: "تسوقي البدل", mix: "كوّني بدلتك", fresh: "وصل جديد", seeAll: "شوفي الكل", shopNow: "تسوقي الآن", isNew: "جديد",
    mixP: "اختاري البليزر والجزء اللي تحت واللون، وشوفي الطقم قبل ما تضيفيه.", jacket: "البليزر", under: "البنطلون أو الجيبة", color: "اللون", size: "المقاس", addSet: "ضيفي الطقم", add: "ضيفي للشنطة", pickSize: "اختاري المقاس الأول.", added: "اتضاف للشنطة.", search: "بحث", sort: "الترتيب", anyS: "كل المقاسات", anyC: "كل الألوان", feat: "المختارة", low: "السعر: الأقل أولًا", high: "السعر: الأعلى أولًا", none: "مفيش قطع بالاختيارات دي.", clear: "امسحي الفلاتر", count: n => `${n} قطعة`, empty: "الشنطة فاضية.", start: "ابدئي التسوق", related: "تلبس معاها", backShop: "كل المنتجات", less: "تقليل الكمية", more: "زيادة الكمية",
    sizeP: "قيسي على الجسم مباشرة بالسنتيمتر. لو بين مقاسين، خدي الأكبر.", bust: "الصدر", waist: "الوسط", hip: "الأرداف", aboutP: "EVAY براند فورمال حريمي. اسمنا بيقول كل حاجة: دايمًا بدل. بنبدأ من البدلة الكاملة، وكل قطعة فيها ينفع تتلبس لوحدها أو مع غيرها.", missing: "المنتج ده مش موجود.", cur: "ج.م", lang: "English", orderT: "طلب جديد من موقع EVAY" },
  en: { menu: "Menu", sale: "Sale", soldOut: "Sold out", buyNow: "Buy it now", spot: "Featured piece", collT: "Shop by collection", lead: "The new EVAY collection", edT: "The coat that finishes the suit", edP: "A long double-breasted cut, made to go over any set in the collection.", desc: "Description", care: "Care", policy: "Delivery, exchange and returns", storesT: "Our stores", map: "Directions", prev: "Previous", next: "Next", view: n => `Picture ${n}`, details: "Details", bag: "Bag", all: "Shop all", close: "Close", total: "Total", checkout: "Check out", name: "Name", phone: "Mobile number", city: "Governorate", address: "Full address", notes: "Notes (optional)", review: "Review order", backBag: "Back to bag", edit: "Edit details", copy: "Copy order", wa: "Send on WhatsApp", fbGo: "Open EVAY on Facebook", copied: "Order copied. Send it to EVAY in a message.", copyNo: "Copying isn't available here. Select the text and copy it.",
    sendHow: "This is your order summary. It has not been sent yet: copy it and message it to EVAY to confirm.", sizes: "Size guide", about: "About EVAY", fb: "EVAY on Facebook", sample: "Products, prices and sizes shown are samples until EVAY's own are added.",
    h1: "A suit for every day that matters", hp: "Women's formal wear: full suits and separates that work together, from the meeting to the occasion.", shopS: "Shop suits", mix: "Build your suit", fresh: "New in", seeAll: "See all", shopNow: "Shop now", isNew: "New",
    mixP: "Choose the blazer, what goes under it and the colour, and see the set before you add it.", jacket: "Blazer", under: "Trousers or skirt", color: "Colour", size: "Size", addSet: "Add the set", add: "Add to bag", pickSize: "Choose a size first.", added: "Added to your bag.", search: "Search", sort: "Sort", anyS: "All sizes", anyC: "All colours", feat: "Featured", low: "Price: low to high", high: "Price: high to low", none: "No pieces match these choices.", clear: "Clear filters", count: n => `${n} ${n === 1 ? "piece" : "pieces"}`, empty: "Your bag is empty.", start: "Start shopping", related: "Wear it with", backShop: "Shop all", less: "Decrease quantity", more: "Increase quantity",
    sizeP: "Measure directly on the body, in centimetres. Between two sizes, take the larger.", bust: "Bust", waist: "Waist", hip: "Hips", aboutP: "EVAY makes women's formal wear. The line says it all: always suits. We start from the full suit, and every piece in it can be worn alone or with another.", missing: "This product isn't here.", cur: "EGP", lang: "العربية", orderT: "New order from the EVAY website" },
};
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const find = id => PRODUCTS.find(p => p.id === id);
let lang = load("evay-lang", "ar") === "en" ? "en" : "ar";
const saved = load("evay-bag", []);
let bag = (Array.isArray(saved) ? saved : []).filter(i => i && find(i.id)?.colors.includes(i.color) && STORE.sizes.includes(i.size) && Number.isInteger(i.qty) && i.qty > 0 && i.qty < 100);
let filter = { cat: "", q: "", size: "", color: "", sort: "" };
let mix = { a: "laila", b: "yara", color: "black", size: 0 };
let pick = {}, spot = 0, current = "";
const shown = {};                       // colour chosen on each card
const t = k => T[lang][k];
const sep = () => lang === "ar" ? "، " : ", ";
const money = n => `${n.toLocaleString("en-US")} ${t("cur")}`;
const nameOf = p => p[lang][0];
const cost = p => p.was ? `<span class="now">${money(p.price)}</span><s>${money(p.was)}</s>` : money(p.price);
const gone = p => STORE.sizes.every(s => p.out?.includes(s));
const shot = (p, color) => p.photos?.length && color === p.colors[0] ? `<img src="${p.photos[0]}" alt="${nameOf(p)}" loading="lazy">` : garment.svg(p.draw, COLORS[color].hex, `${nameOf(p)}${sep()}${COLORS[color][lang]}`);
const swatches = (list, on, attr) => `<div class="sw">${list.map(c => `<button type="button" ${attr}="${c}" aria-pressed="${c === on}" aria-label="${COLORS[c][lang]}" title="${COLORS[c][lang]}"><i style="background:${COLORS[c].hex}"></i></button>`).join("")}</div>`;
const sizes = (on, attr, out = []) => `<div class="pick">${STORE.sizes.map(s => `<button type="button" ${attr}="${s}" aria-pressed="${s === on}" ${out.includes(s) ? `disabled aria-label="${s}, ${t("soldOut")}"` : ""}>${s}</button>`).join("")}</div>`;
const card = p => { const c = shown[p.id] || p.colors[0]; return `<article class="card" data-card="${p.id}"><a href="#p-${p.id}"><div class="shot">${shot(p, c)}${gone(p) || p.was || p.isNew ? `<span class="tag">${t(gone(p) ? "soldOut" : p.was ? "sale" : "isNew")}</span>` : ""}</div><h3>${nameOf(p)}</h3><p class="price">${cost(p)}</p></a>${swatches(p.colors, c, "data-cc")}</article>`; };

const heroArt = () => `<svg viewBox="8 14 484 536" aria-hidden="true"><g transform="translate(222 0)">${garment.figure({ top: "double", bottom: "wide" }, COLORS.ivory.hex)}</g><g transform="translate(-14 0)">${garment.figure({ top: "blazer", bottom: "straight" }, COLORS.burgundy.hex)}</g></svg>`;

const views = {
  home: () => `<section class="dark band hero"><div><h1>${t("h1")}</h1><p>${t("hp")}</p><div class="row"><a class="btn" href="#suits">${t("shopS")}</a><a class="btn line" href="#mix">${t("mix")}</a></div></div><div class="pic frame">${heroArt()}</div></section>
  <div class="ticker" aria-hidden="true"><div>${"<span>EVAY. ALWAYS SUITS.</span><span>WOMEN FORMAL WEAR</span>".repeat(10)}</div></div>
  <section class="band"><div class="top"><h2>${t("fresh")}</h2><div class="arrows">${arrow(-1)}${arrow(1)}</div></div><div class="rail" id="lead"><a class="lead" href="#shop">${garment.svg({ top: "coat" }, COLORS.ivory.hex)}<b>${t("lead")}</b><span>${t("seeAll")}</span></a>${PRODUCTS.filter(p => p.isNew).map(card).join("")}</div><div class="track"><i></i></div><p class="mid"><a class="btn" href="#shop">${t("all")}</a></p></section>
  <section class="band" id="spot" style="padding-top:0">${spotlight()}</section>
  <section class="band" style="padding-block:0"><div class="top"><h2>${t("collT")}</h2><div class="arrows">${arrow(-1)}${arrow(1)}</div></div><div class="rail big">${CATEGORIES.map((c, i) => { const [k, bg] = [["black", "#d9d4cc"], ["ivory", "#7b1831"], ["navy", "#cfd3da"], ["burgundy", "#ead9d6"], ["white", "#b98d5c"], ["olive", "#e3e0d2"]][i]; return `<a class="coll" style="background:${bg}" href="#${c.id}">${garment.svg(PRODUCTS.find(p => p.cat === c.id).draw, COLORS[k].hex)}<b>${c[lang]}</b></a>`; }).join("")}</div></section>
  ${rail(CATEGORIES[1][lang], "blazers", PRODUCTS.filter(p => p.cat === "blazers"))}
  <section class="edit" style="margin-top:clamp(36px,5vw,72px)">${garment.svg({ top: "coat" }, COLORS.camel.hex, "", "40 24 220 230")}<div><h2>${t("edT")}</h2><p>${t("edP")}</p><a class="btn" href="#dresses">${t("shopNow")}</a></div></section>
  ${rail(CATEGORIES[4][lang], "shirts", PRODUCTS.filter(p => p.cat === "shirts"))}
  ${STORE.stores.length ? `<section class="band" style="padding-bottom:0"><div class="band stores"><h2>${t("storesT")}</h2><ul>${STORE.stores.map(x => `<li>${x[lang]} ${x.map ? `<a href="${x.map}">${t("map")}</a>` : ""}</li>`).join("")}</ul></div></section>` : ""}
  ${block("suits")}
  <section class="dark band" id="mixer">${mixer()}</section>
  ${block("trousers")}`,
  shop: () => `<section class="band"><div class="top"><h1>${filter.cat ? CATEGORIES.find(c => c.id === filter.cat)[lang] : t("all")}</h1><p class="note" id="count" role="status"></p></div>
  <div class="filters"><label>${t("search")}<input id="f-q" type="search"></label>
  <label>${t("size")}<select id="f-size"><option value="">${t("anyS")}</option>${STORE.sizes.map(s => `<option>${s}</option>`).join("")}</select></label>
  <label>${t("color")}<select id="f-color"><option value="">${t("anyC")}</option>${Object.entries(COLORS).map(([k, c]) => `<option value="${k}">${c[lang]}</option>`).join("")}</select></label>
  <label>${t("sort")}<select id="f-sort"><option value="">${t("feat")}</option><option value="low">${t("low")}</option><option value="high">${t("high")}</option></select></label></div>
  <p class="note" style="margin-bottom:22px" ${STORE.sample ? "" : "hidden"}>${t("sample")}</p><div id="list"></div></section>`,
  product: p => { const c = pick.color; return `<section class="band"><a class="back" href="#shop">${t("backShop")}</a><div class="prod">${gallery(p, c)}<div><h1>${nameOf(p)}</h1><p class="price">${cost(p)}</p>
  <fieldset><legend>${t("color")}: ${COLORS[c][lang]}</legend>${swatches(p.colors, c, "data-pc")}</fieldset><fieldset><legend>${t("size")}</legend>${sizes(pick.size, "data-ps", p.out)}</fieldset>
  <div class="buy"><div class="row"><button class="btn" id="add" style="flex:1">${t("add")}</button><button class="btn line" id="buy" style="flex:1">${t("buyNow")}</button></div><p class="msg" id="msg" role="status"></p></div>${fold(t("desc"), p[lang][1], true)}${fold(t("care"), STORE.care[lang])}${fold(t("policy"), STORE.policy[lang])}${fold(t("sizes"), `<p>${t("sizeP")}</p>${views.table()}`)}</div></div></section>
  <section class="band" style="padding-top:0"><div class="top"><h2>${t("related")}</h2></div><div class="grid">${PRODUCTS.filter(x => x.cat !== p.cat && x.cat !== "suits" && x.colors.some(k => p.colors.includes(k))).slice(0, 4).map(card).join("")}</div></section>`; },
  sizes: () => `<section class="band two"><div><h1>${t("sizes")}</h1><p>${t("sizeP")}</p><p ${STORE.sample ? "" : "hidden"}>${t("sample")}</p></div>${views.table()}</section>`,
  table: () => `<table><thead><tr><th>${t("size")}</th><th>${t("bust")}</th><th>${t("waist")}</th><th>${t("hip")}</th></tr></thead><tbody>${STORE.sizes.map((s, i) => `<tr><td><b>${s}</b></td><td>${84 + i * 4}</td><td>${66 + i * 4}</td><td>${92 + i * 4}</td></tr>`).join("")}</tbody></table>`,
  about: () => `<section class="dark band hero"><div><h1>${t("about")}</h1><p>${t("aboutP")}</p><div class="row"><a class="btn" href="#shop">${t("all")}</a></div></div><div class="pic" style="padding:0"><svg viewBox="104 78 628 270" style="height:auto"><use href="#full"/></svg></div></section>`,
};

const rail = (title, id, list) => `<section class="band" style="padding-bottom:0"><div class="top"><h2>${title}</h2><div class="arrows">${arrow(-1)}${arrow(1)}</div></div><div class="rail">${list.map(card).join("")}</div><p style="margin-top:18px"><a href="#${id}">${t("seeAll")}</a></p></section>`;
const arrow = n => `<button data-go="${n}" aria-label="${t(n < 0 ? "prev" : "next")}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${n < 0 ? "M15 5L8 12L15 19" : "M9 5L16 12L9 19"}"/></svg></button>`;
const block = id => `<section class="band"><div class="top"><h2>${CATEGORIES.find(c => c.id === id)[lang]}</h2><a href="#${id}">${t("seeAll")}</a></div><div class="grid">${PRODUCTS.filter(p => p.cat === id).slice(0, 4).map(card).join("")}</div></section>`;
function spotlight() {
  const p = find(STORE.featured), c = p.colors[0];
  return `<div class="spot"><a class="shot frame" href="#p-${p.id}">${shot(p, c)}</a><div><p>${t("spot")}</p><h2>${nameOf(p)}</h2><p class="price" style="font-size:22px;margin:8px 0">${cost(p)}</p><p>${p[lang][1]}</p><fieldset><legend>${t("size")}</legend>${sizes(spot, "data-ss", p.out)}</fieldset><div class="buy"><button class="btn" id="spotBuy">${t("add")}</button><p class="msg" id="spotMsg" role="status"></p></div></div></div>`;
}
function gallery(p, c) {
  const pics = p.photos?.length && c === p.colors[0] ? p.photos.map((x, i) => `<img src="${x}" alt="${nameOf(p)}, ${t("view")(i + 1)}">`)
    : [shot(p, c), ...(p.draw.top ? ["70 30 160 200"] : ["85 44 130 160"]).map(v => garment.svg(p.draw, COLORS[c].hex, `${nameOf(p)}, ${t("details")}`, v))];
  return `<div class="gal"><div class="slides">${pics.map((x, i) => `<div class="shot ${i ? "" : "frame"}">${x}</div>`).join("")}</div><div class="dots">${pics.map((x, i) => `<button data-dot="${i}" aria-label="${t("view")(i + 1)}" ${i ? "" : "aria-current=true"}><i></i></button>`).join("")}</div></div>`;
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
  return `<div class="build"><div class="stage frame">${garment.svg({ top: a.draw.top, bottom: b.draw.bottom }, COLORS[mix.color].hex, `${nameOf(a)} + ${nameOf(b)}${sep()}${COLORS[mix.color][lang]}`)}</div><div><h2>${t("mix")}</h2><p style="margin-top:12px;color:#cfccc8">${t("mixP")}</p>
  <fieldset><legend>${t("jacket")}</legend>${opt(["blazers"], a.id, "data-ma")}</fieldset><fieldset><legend>${t("under")}</legend>${opt(["trousers", "skirts"], b.id, "data-mb")}</fieldset>
  <fieldset><legend>${t("color")}: ${COLORS[mix.color][lang]}</legend>${swatches(both, mix.color, "data-mc")}</fieldset><fieldset><legend>${t("size")}</legend>${sizes(mix.size, "data-ms", out)}</fieldset>
  <div class="sum"><b class="price">${money(a.price + b.price)}</b><button class="btn" id="addSet">${t("addSet")}</button></div><p class="msg" id="mixMsg" role="status" style="color:#fff"></p></div></div>`;
}

function list() {
  const q = filter.q.trim().toLowerCase();
  let r = PRODUCTS.filter(p => (!filter.cat || p.cat === filter.cat) && (!filter.color || p.colors.includes(filter.color)) && (!filter.size || (p.sizes || STORE.sizes).includes(+filter.size)) && (!q || [...p.ar, ...p.en].join(" ").toLowerCase().includes(q)));
  if (filter.sort) r = [...r].sort((a, b) => filter.sort === "low" ? a.price - b.price : b.price - a.price);
  if (filter.color) for (const p of r) shown[p.id] = filter.color;
  $("#count").textContent = t("count")(r.length);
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
  else if (h === "shop" || CATEGORIES.some(c => c.id === h)) {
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
  document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  $$("[data-t]").forEach(e => e.textContent = t(e.dataset.t));
  $$("[data-l]").forEach(e => e.setAttribute("aria-label", t(e.dataset.l)));
  $("#lang").textContent = t("lang");
  const links = CATEGORIES.map(c => [c.id, c[lang]]);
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
  $("#has").hidden = !bag.length; $("#tot").textContent = money(total());
  redraw($("#items"), bag.map((i, n) => { const p = find(i.id); return `<div class="item"><div class="shot">${shot(p, i.color)}</div><div><h3>${nameOf(p)}</h3><p class="note">${COLORS[i.color][lang]}${sep()}${t("size")} ${i.size}</p><div class="qty"><button data-minus="${n}" aria-label="${t("less")}">−</button><b>${i.qty}</b><button data-plus="${n}" aria-label="${t("more")}">+</button></div></div><span class="price">${money(p.price * i.qty)}</span></div>`; }).join("") || `<div class="empty"><p>${t("empty")}</p><button class="btn" id="startShop">${t("start")}</button></div>`);
}
function put(id, color, size) {
  const i = bag.find(i => i.id === id && i.color === color && i.size === size);
  i ? i.qty = Math.min(99, i.qty + 1) : bag.push({ id, color, size, qty: 1 });
  drawBag();
}
const step = n => { [1, 2, 3].forEach(i => $("#s" + i).hidden = i !== n); $("#copied").textContent = ""; };
const openBag = () => { step(1); if (!$("#bag").open) $("#bag").showModal(); };
function orderText() {
  const v = id => $("#c-" + id).value.trim();
  return [t("orderT"), "", ...bag.map(i => `${i.qty} × ${nameOf(find(i.id))}${sep()}${COLORS[i.color][lang]}${sep()}${t("size")} ${i.size}: ${money(find(i.id).price * i.qty)}`), `${t("total")}: ${money(total())}`, "",
    ...["name", "phone", "city", "address"].map(k => `${t(k)}: ${v(k)}`), ...(v("notes") ? [`${t("notes")}: ${v("notes")}`] : [])].join("\n");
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
  if (d.go) { const r = b.closest("section").querySelector(".rail"); r.scrollBy({ left: +d.go * (lang === "ar" ? -1 : 1) * r.clientWidth * .8, behavior: "smooth" }); return; }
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
$("#lang").onclick = () => { lang = lang === "ar" ? "en" : "ar"; save("evay-lang", lang); chrome(); route(true); };
addEventListener("hashchange", () => route());
chrome(); route();
}
