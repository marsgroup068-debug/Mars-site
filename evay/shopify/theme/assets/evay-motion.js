// Reveals as sections come into view, the logo, the hero following the pointer, and the ticker following the scroll.
if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
  const all = s => [...document.querySelectorAll(s)];

  // Any action skips the opening.
  const intro = document.querySelector('.ev-intro');
  if (document.documentElement.classList.contains('ev-intro-on') && intro) {
    const skip = () => { document.documentElement.style.setProperty('--ev-start', '0s'); for (const a of intro.getAnimations({ subtree: true })) a.finish(); };
    for (const e of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(e, skip, { once: true, passive: true });
  }

  for (const h of all('.ev h2')) {
    if (h.children.length || h.getBoundingClientRect().top < innerHeight) continue;
    const words = h.textContent.trim().split(/\s+/);
    h.replaceChildren(...words.flatMap((w, i) => {
      const o = document.createElement('span'), s = document.createElement('span');
      o.className = 'ev-w'; s.textContent = w; s.style.setProperty('--i', i); o.append(s);
      return i ? [' ', o] : [o];
    }));
  }
  // Only what is still below the screen waits, so nothing visible is ever hidden.
  const seen = new IntersectionObserver(list => {
    for (const e of list) if (e.isIntersecting) { e.target.classList.remove('ev-wait'); seen.unobserve(e.target); }
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  for (const e of all('.ev h2,.ev-rail,.ev-grid,.ev-tiles,.ev-spot .ev-frame,.ev-stage,.ev-foot>div:first-child,.ev-about')) {
    if (e.closest('[data-ev-collection]') || e.getBoundingClientRect().top < innerHeight) continue;
    [...e.children].forEach((c, i) => c.tagName === 'LI' && c.style.setProperty('--i', i));
    e.classList.add('ev-see', 'ev-wait');
    seen.observe(e);
  }

  for (const logo of all('.ev-logo')) {
    const a = logo.closest('a');
    a?.addEventListener('pointerenter', () => a.classList.add('ev-play'));
    a?.addEventListener('animationend', () => { if (!a.getAnimations({ subtree: true }).some(x => x.playState === 'running')) a.classList.remove('ev-play'); });
  }

  const hero = document.querySelector('.ev-hero');
  if (hero && matchMedia('(hover:hover)').matches) {
    let x = 0, y = 0, tx = 0, ty = 0, on = false;
    const step = () => {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      hero.style.setProperty('--mx', x.toFixed(4)); hero.style.setProperty('--my', y.toFixed(4));
      on = Math.abs(tx - x) + Math.abs(ty - y) > 0.002;
      if (on) requestAnimationFrame(step);
    };
    const to = (a, b) => { tx = a; ty = b; if (!on) { on = true; requestAnimationFrame(step); } };
    hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); to((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1); });
    hero.addEventListener('pointerleave', () => to(0, 0));
  }

  const run = document.querySelector('.ev-ticker div')?.getAnimations()[0];
  if (run) {
    let last = scrollY, rate = 1, busy = false;
    const calm = () => { rate += (1 - rate) * 0.06; if (Math.abs(rate - 1) < 0.02) { rate = 1; busy = false; } run.playbackRate = rate; if (busy) requestAnimationFrame(calm); };
    addEventListener('scroll', () => {
      rate = Math.min(9, rate + Math.abs(scrollY - last) * 0.03); last = scrollY;
      if (!busy) { busy = true; requestAnimationFrame(calm); }
    }, { passive: true });
  }
}
