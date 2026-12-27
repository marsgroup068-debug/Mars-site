// Carousel arrows, the suit builder, and approximate prices in other currencies.
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ev-go]');
  if (!b) return;
  const r = b.closest('.ev').querySelector('.ev-rail');
  r.scrollBy({ left: b.dataset.evGo * (document.documentElement.dir === 'rtl' ? -1 : 1) * r.clientWidth * 0.75, behavior: still ? 'auto' : 'smooth' });
});

function builder(root) {
  const D = JSON.parse(root.querySelector('[type="application/json"]').textContent);
  const q = s => root.querySelector(s), form = q('form'), pick = { a: 0, b: 0, color: '', size: '' };
  const uniq = (p, k) => [...new Set(p.v.map(v => v[k]).filter(Boolean))];
  const find = p => p.v.find(v => v.option1 === pick.color && v.option2 === pick.size);
  const money = c => D.money.replace(/\{\{.*?\}\}/, (c / 100).toLocaleString('en', { minimumFractionDigits: 2 }));
  const fill = (name, rows) => {
    const box = q(`[data-list="${name}"]`), had = box.contains(document.activeElement);
    box.replaceChildren(...rows.map(([value, text, off]) => {
      const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
      i.type = 'radio'; i.name = name; i.value = value; i.disabled = !!off;
      i.checked = String(pick[name]) === String(value);
      s.textContent = text; l.append(i, s); return l;
    }));
    if (had) box.querySelector('input:checked')?.focus();
  };
  const photo = p => {
    const own = p.v.find(v => v.option1 === pick.color && v.featured_image);
    return own ? own.featured_image.src : p.m[uniq(p, 'option1').indexOf(pick.color)] ?? p.m[0] ?? '';
  };
  function draw() {
    const a = D.a[pick.a], b = D.b[pick.b];
    const colors = uniq(a, 'option1').filter(c => uniq(b, 'option1').includes(c));
    if (!colors.includes(pick.color)) pick.color = colors[0] ?? '';
    const sizes = uniq(a, 'option2').filter(s => uniq(b, 'option2').includes(s));
    const ok = s => [a, b].every(p => p.v.some(v => v.option1 === pick.color && v.option2 === s && v.available));
    if (!ok(pick.size)) pick.size = '';
    fill('a', D.a.map((p, i) => [i, p.t])); fill('b', D.b.map((p, i) => [i, p.t]));
    fill('color', colors.map(c => [c, c])); fill('size', sizes.map(s => [s, s, !ok(s)]));
    for (const [k, p] of [['a', a], ['b', b]]) { const im = q(`[data-img="${k}"]`); im.src = photo(p); im.alt = `${p.t} ${pick.color}`; }
    q('[data-total]').textContent = money((find(a) ?? a.v[0]).price + (find(b) ?? b.v[0]).price);
    q('[data-msg]').textContent = colors.length ? '' : D.none;
  }
  form.addEventListener('change', e => { const n = e.target.name; pick[n] = n.length === 1 ? +e.target.value : e.target.value; draw(); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const vs = [find(D.a[pick.a]), find(D.b[pick.b])], msg = q('[data-msg]'), btn = q('button');
    if (!pick.color) { msg.textContent = D.none; return; }
    if (!vs.every(Boolean)) { msg.textContent = D.pick; return; }
    btn.disabled = true;
    try {
      const r = await fetch(`${D.add}.js`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ items: vs.map(v => ({ id: v.id, quantity: 1 })) }) });
      if (!r.ok) throw new Error(r.status);
      location.href = D.cart;
    } catch { msg.textContent = D.fail; btn.disabled = false; }
  });
  draw();
}
const root = document.getElementById('evay-builder');
if (root) builder(root);

function currency(box) {
  const base = box.dataset.base, low = base.toLowerCase(), lang = document.documentElement.lang;
  const codes = 'AED AFN ALL AMD ANG AOA ARS AUD AWG AZN BAM BBD BDT BGN BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CLP CNY COP CRC CUC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD UYU UZS VES VND VUV WST XAF XCD XOF XPF YER ZAR ZMW'.split(' ');
  const names = new Intl.DisplayNames([lang], { type: 'currency' });
  for (const c of codes) if (c !== base) box.add(new Option(`${c} · ${names.of(c)}`, c));
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let cur = read('evay-cur') ?? '', rates = null, watching = false, timer;
  if (!codes.includes(cur)) cur = '';
  box.value = cur;
  const PRICE = /(?:LE|E£|EGP)\s?(\d[\d,]*(?:\.\d+)?)/;
  function show() {
    const rate = rates?.[cur.toLowerCase()];
    if (!cur) return;
    if (!rate) return;
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), found = [];
    while (walk.nextNode()) {
      const n = walk.currentNode, m = PRICE.exec(n.data);
      if (m && !n.parentElement.closest('script,style,select,template,.ev-approx') && n.nextSibling?.className !== 'ev-approx') found.push([n, m]);
    }
    for (const [n, m] of found) {
      const v = parseFloat(m[1].replaceAll(',', '')) * rate, s = document.createElement('span');
      const round = v >= 100 ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {};
      s.className = 'ev-approx';
      s.textContent = ` ≈ ${new Intl.NumberFormat(lang, { style: 'currency', currency: cur, numberingSystem: 'latn', ...round }).format(v)}`;
      n.after(s);
    }
  }
  async function load() {
    const old = read('evay-rates');
    if (old && Date.now() - old.at < 432e5) return old.r;
    for (const host of ['https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest', 'https://latest.currency-api.pages.dev']) {
      try {
        const r = (await (await fetch(`${host}/v1/currencies/${low}.min.json`)).json())[low];
        if (r) { save('evay-rates', { at: Date.now(), r }); return r; }
      } catch {}
    }
    return old?.r;
  }
  async function apply() {
    document.querySelectorAll('.ev-approx').forEach(e => e.remove());
    if (!cur) return;
    rates ??= await load();
    show();
    if (watching) return;
    watching = true;
    new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(show, 150); }).observe(document.body, { childList: true, subtree: true });
  }
  box.addEventListener('change', () => { cur = box.value; save('evay-cur', cur); apply(); });
  apply();
}
const box = document.getElementById('ev-currency');
if (box) currency(box);
