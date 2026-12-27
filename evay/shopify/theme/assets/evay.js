// Carousel arrows, and approximate prices in other currencies.
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ev-go]');
  if (!b) return;
  const r = b.closest('.ev').querySelector('.ev-rail');
  r.scrollBy({ left: b.dataset.evGo * (document.documentElement.dir === 'rtl' ? -1 : 1) * r.clientWidth * 0.75, behavior: still ? 'auto' : 'smooth' });
});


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
  const PRICE = /(?:LE|E£|EGP)\s?(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s?ج\.م/;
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
      const v = parseFloat((m[1] ?? m[2]).replaceAll(',', '')) * rate, s = document.createElement('span');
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
