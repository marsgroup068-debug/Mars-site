// Product cards, the product page, collection filters and the suit builder.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const data = root => JSON.parse($('[data-ev-json]', root).textContent);
const ID = 0, COLOR = 1, SIZE = 2, OPEN = 3, PRICE = 4, WAS = 5;
const money = (d, cents) => d.f.replace('0', (cents / 100).toLocaleString('en', { minimumFractionDigits: cents % 100 ? 2 : 0 }));
const sizesOf = d => [...new Set(d.v.map(v => v[SIZE]))];
const variant = (d, color, size) => d.v.find(v => v[COLOR] === color && v[SIZE] === size);
const pics = (d, c) => { const i = d.c.findIndex(x => x.v === c), own = d.c[i]?.i ?? []; return own.length ? own : d.m.length === d.c.length && d.m[i] ? [d.m[i]] : d.m; };
const width = (url, w) => { const u = new URL(url, location.href); u.searchParams.set('width', w); return u.href; };

function swatches(box, colors, on, pick) {
  const had = box.contains(document.activeElement);
  box.replaceChildren(...colors.map(c => {
    const b = el('button', { type: 'button', title: c.l, onclick: () => pick(c.v) }, el('i'));
    b.setAttribute('aria-label', c.l); b.setAttribute('aria-pressed', c.v === on);
    b.firstChild.style.background = c.h || `center/cover url("${width(c.i[0] ?? '', 80)}")`;
    return b;
  }));
  if (had) $('[aria-pressed=true]', box)?.focus();
}
function radios(box, name, rows, on, pick) {
  const had = box.contains(document.activeElement);
  box.replaceChildren(...rows.map(([value, text, off]) => el('label', {}, el('input', { type: 'radio', name, value, disabled: !!off, checked: String(value) === String(on), onchange: () => pick(value) }), el('span', { textContent: text }))));
  if (had) $('input:checked', box)?.focus();
}

// Adds to the bag and lets the theme's own cart drawer and counter update themselves.
async function add(from, ids) {
  const routes = typeof Theme === 'undefined' ? {} : Theme.routes, cartUrl = routes.cart_url ?? '/cart';
  const sections = $$('cart-items-component').map(e => e.dataset.sectionId).filter(Boolean).join(',');
  let Update, wait;
  try { ({ CartLinesUpdateEvent: Update } = await import('@shopify/events')); } catch {}
  const r = await fetch(routes.cart_add_url ?? '/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ items: ids.map(id => ({ id, quantity: 1 })), sections }) });
  const reply = await r.json();
  if (!r.ok) throw new Error(reply.description ?? r.status);
  if (!Update) { location.href = cartUrl; return; }
  wait = Update.createPromise();
  from.dispatchEvent(new Update({ action: 'add', context: 'product', lines: ids.map(id => ({ merchandiseId: String(id), quantity: 1 })), promise: wait.promise }));
  const cart = await (await fetch(`${cartUrl}.js`, { headers: { Accept: 'application/json' } })).json();
  wait.resolve({ cart: Update.createCartFromAjaxResponse(cart), detail: { items: cart.items, sections: reply.sections, source: 'evay', itemCount: ids.length, didError: false } });
}
async function run(btn, msg, job) {
  btn.disabled = true; btn.setAttribute('aria-busy', 'true'); msg.textContent = '';
  try { await job(); } catch (e) { console.error(e); msg.textContent = msg.dataset.fail; }
  btn.disabled = false; btn.removeAttribute('aria-busy');
}

function card(root) {
  const d = data(root), img = $('[data-main]', root), msg = $('[data-msg]', root), quick = $('[data-quick]', root);
  let color = (d.v.find(v => v[OPEN]) ?? d.v[0])[COLOR];
  const draw = first => {
    if (!first && img) { img.removeAttribute('srcset'); img.src = width(pics(d, color)[0], 900); }
    swatches($('[data-sw]', root), d.c, color, c => { color = c; draw(); });
    quick.replaceChildren(...sizesOf(d).map(s => {
      const v = variant(d, color, s), b = el('button', { type: 'button', textContent: s, disabled: !v?.[OPEN] });
      b.setAttribute('aria-label', `${quick.dataset.label} ${s}`);
      b.onclick = () => run(b, msg, () => add(root, [v[ID]]));
      return b;
    }));
    for (const a of $$('a', root)) a.href = `${d.u}${d.u.includes('?') ? '&' : '?'}variant=${d.v.find(v => v[COLOR] === color)[ID]}`;
  };
  root.evay = { d, show: c => { if (color !== c && d.c.some(x => x.v === c)) { color = c; draw(); } } };
  if (d.c.length) color = d.c[0].v;
  draw(true);
}

function product(root) {
  const d = data(root), msg = $('[data-msg]', root), gal = $('[data-gal]', root), img = $('[data-main]', root), price = $('[data-price]', root);
  const asked = d.v.find(v => String(v[ID]) === new URLSearchParams(location.search).get('variant'));
  let color = (gal && asked?.[COLOR]) || (d.c[0]?.v ?? ''), size = '';
  const sizes = sizesOf(d), one = sizes.length === 1 && d.v.length === Math.max(1, d.c.length);
  if (one) size = sizes[0];
  const shots = () => {
    const list = pics(d, color);
    if (img) { img.removeAttribute('srcset'); img.src = width(list[0], 1400); img.alt = d.t; }
    if (!gal || !list.length) return;
    const make = (src, cls, n) => el('div', { className: `ev-shot ${cls}` }, el('img', { src, alt: `${d.t}, ${n}`, loading: n > 1 ? 'lazy' : 'eager' }));
    gal.replaceChildren(...list.map((s, i) => make(s, i ? '' : 'ev-frame', i + 1)), ...(list.length === 1 ? [make(list[0], 'ev-near', 2), make(list[0], 'ev-near ev-low', 3)] : []));
  };
  const draw = () => {
    const c = d.c.find(x => x.v === color);
    $('[data-colors]', root).hidden = !d.c.length;
    $('[data-size-set]', root).hidden = one;
    $('[data-color-name]', root).textContent = c?.l ?? '';
    swatches($('[data-sw]', root), d.c, color, v => { color = v; if (!variant(d, color, size)?.[OPEN]) size = one ? size : ''; shots(); draw(); });
    radios($('[data-sizes]', root), 'size', sizes.map(s => [s, s, !variant(d, color, s)?.[OPEN]]), size, v => { size = v; msg.textContent = ''; draw(); });
    const v = variant(d, color, size) ?? d.v.find(x => x[COLOR] === color) ?? d.v[0];
    price.replaceChildren(...(v[WAS] > v[PRICE] ? [el('span', { className: 'ev-now', textContent: money(d, v[PRICE]) }), ' ', el('s', { textContent: money(d, v[WAS]) })] : [money(d, v[PRICE])]));
  };
  const go = (btn, after) => {
    const v = variant(d, color, size);
    if (!v) { msg.textContent = msg.dataset.pick; $('[data-sizes]', root).scrollIntoView({ block: 'center' }); return; }
    if (!v[OPEN]) { msg.textContent = msg.dataset.out; return; }
    run(btn, msg, () => after ? buy(v[ID]) : add(root, [v[ID]]));
  };
  // Buy now opens the checkout with this piece only and leaves the bag as it is.
  const buy = id => { location.href = `/cart/${id}:1`; };
  $('[data-buy]', root).addEventListener('submit', e => { e.preventDefault(); go($('[type=submit]', root)); });
  $('[data-now]', root)?.addEventListener('click', e => go(e.currentTarget, true));
  if (gal) shots();
  draw();
}

function collection(root) {
  const cards = $$('[data-ev-card]', root), known = new Map(), sizes = new Set();
  for (const c of cards) { c.evay.d.c.forEach(x => known.has(x.v) || known.set(x.v, x)); if (c.evay.d.c.length) sizesOf(c.evay.d).forEach(s => sizes.add(s)); }
  let color = '', size = '';
  const draw = () => {
    swatches($('[data-f-colors]', root), [...known.values()], color, c => { color = color === c ? '' : c; draw(); });
    $('[data-f-sizes]', root).replaceChildren(...[...sizes].sort((a, b) => a - b).map(s => { const b = el('button', { type: 'button', textContent: s, onclick: () => { size = size === s ? '' : s; draw(); $$('[data-f-sizes] button', root).find(x => x.textContent === s).focus(); } }); b.setAttribute('aria-pressed', s === size); return b; }));
    let n = 0;
    for (const c of cards) {
      const ok = c.evay.d.v.some(v => (!color || v[COLOR] === color) && (!size || (v[SIZE] === size && v[OPEN])));
      c.closest('li').hidden = !ok; n += ok;
      if (ok && color) c.evay.show(color);
    }
    if (!$('[data-filters]', root).hidden) $('[data-count]', root).textContent = n;
    $('[data-none]', root).hidden = n > 0; $('[data-clear]', root).hidden = !color && !size;
  };
  $('[data-clear]', root).onclick = () => { color = size = ''; draw(); };
  $('[data-sort]', root).onchange = e => { const u = new URL(location.href); u.searchParams.set('sort_by', e.target.value); u.searchParams.delete('page'); location.href = u; };
  draw();
}

// The new piece comes in from its own side while the frame closes on it and lets go.
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
function bring(im, src, from) {
  const had = im.getAttribute('src');
  if (had === src) return false;
  im.src = src;
  if (had && !calm) im.decode().catch(() => {}).then(() => im.animate([{ transform: `translateY(${from}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' }));
  return !!had;
}
function snap(stage) {
  if (calm) return;
  for (const [pseudoElement, move] of [['::before', 'translate(-20px,20px)'], ['::after', 'translate(20px,-20px)']]) stage.animate([{ transform: 'none' }, { transform: move, offset: 0.35 }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.32,.72,0,1)', pseudoElement });
}

function builder(root) {
  const D = data(root), pick = { a: 0, b: Math.min(1, D.b.length - 1), color: '', sizeA: '', sizeB: '' }, msg = $('[data-msg]', root), stage = $('.ev-stage', root);
  const chosen = () => [variant(D.a[pick.a], pick.color, pick.sizeA), variant(D.b[pick.b], pick.color, pick.sizeB)];
  function draw() {
    const a = D.a[pick.a], b = D.b[pick.b], colors = a.c.filter(c => b.c.some(x => x.v === c.v));
    if (!colors.some(c => c.v === pick.color)) pick.color = colors[0]?.v ?? '';
    const set = k => v => { pick[k] = v; draw(); };
    radios($('[data-list=a]', root), 'a', D.a.map((p, i) => [i, p.t]), pick.a, set('a'));
    radios($('[data-list=b]', root), 'b', D.b.map((p, i) => [i, p.t]), pick.b, set('b'));
    // Each piece keeps its own size, so the two can differ.
    for (const [k, d] of [['sizeA', a], ['sizeB', b]]) {
      const ok = s => variant(d, pick.color, s)?.[OPEN];
      if (!ok(pick[k])) pick[k] = '';
      radios($(`[data-list=${k}]`, root), k, sizesOf(d).map(s => [s, s, !ok(s)]), pick[k], set(k));
    }
    swatches($('[data-sw]', root), colors, pick.color, set('color'));
    const col = colors.find(c => c.v === pick.color);
    $('[data-color-name]', root).textContent = col?.l ?? '';
    const ca = a.c.find(c => c.v === pick.color), cb = b.c.find(c => c.v === pick.color), pair = !ca?.z || !cb?.z;
    stage.classList.toggle('ev-pair', pair);
    let moved = false;
    for (const [k, d, c, from] of [['a', a, ca, -9], ['b', b, cb, 9]]) {
      const im = $(`[data-img=${k}]`, root);
      im.onerror = () => { im.onerror = null; stage.classList.add('ev-pair'); $('[data-img=a]', root).src = pics(a, pick.color)[0]; $('[data-img=b]', root).src = pics(b, pick.color)[0]; };
      moved = bring(im, pair ? pics(d, pick.color)[0] ?? '' : c.z, from) || moved; im.alt = `${d.t}, ${col?.l ?? ''}`;
    }
    if (moved) snap(stage);
    const [x, y] = chosen();
    $('[data-total]', root).textContent = money(a, (x ?? a.v[0])[PRICE] + (y ?? b.v[0])[PRICE]);
    msg.textContent = colors.length ? '' : msg.dataset.none;
  }
  $('form', root).addEventListener('submit', e => {
    e.preventDefault();
    if (!pick.color) return;
    const v = chosen(), missing = ['a', 'b'].filter((k, i) => !v[i]);
    if (missing.length) { msg.textContent = `${missing.map(k => $(`[data-size-name=${k}]`, root).textContent).join(' + ')}: ${msg.dataset.pick}`; return; }
    run($('.ev-btn', root), msg, () => add(root, v.map(x => x[ID])));
  });
  draw();
}

const safe = f => root => { try { f(root); } catch (e) { console.error('[evay]', e); } };
$$('[data-ev-card]').forEach(safe(card));
$$('[data-ev-product]').forEach(safe(product));
$$('[data-ev-collection]').forEach(safe(collection));
if ($('#evay-builder')) safe(builder)($('#evay-builder'));
