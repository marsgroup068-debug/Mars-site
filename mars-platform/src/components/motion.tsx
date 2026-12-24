"use client";
import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { MARK } from "@/lib/mark";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** How much scrolling moves the row of services by its own width. */
const PACE = .7;
const REVEAL = "h2, .lead, .cards > li, .steps > li, .facts > div, .story > p, blockquote, .role, .figures > div, .brands > li, .works > li, .gets > div, .rules > div, .plans > li, .packs > div, .rail > li, .show header, .chief > img, .crossed > li, .manifesto strong, .diagnose, .demo, .compare, figure, .series > div, .piece-card, .faq details, .panel";

/** Smooth wheel scrolling, and parts of the page arriving as they are reached. Without scripts, or with reduced motion, everything is simply there. */
export function Motion() {
  const path = usePathname(), lenis = useRef<Lenis>(null);
  useEffect(() => {
    if (still()) return;
    const l = lenis.current = new Lenis({ autoRaf: true, lerp: .11, anchors: true });
    return () => { l.destroy(); lenis.current = null; };
  }, []);
  useEffect(() => {
    lenis.current?.scrollTo(scrollY, { immediate: true, force: true });
    const main = document.getElementById("main")!, scenes = new IntersectionObserver((list) => list.forEach((e) => e.target.toggleAttribute("data-live", e.isIntersecting)));
    if (still()) return;
    document.documentElement.dataset.motion = "";
    // Sections held in place while they are scrolled through: --p runs from 0 to 1, and the row of services moves sideways.
    const pins = [...main.querySelectorAll<HTMLElement>("[data-pin]")], rails = [...main.querySelectorAll<HTMLElement>("[data-rail]")], wide = matchMedia("(min-width: 1081px) and (min-height: 640px)");
    const far = (r: HTMLElement) => { const row = r.querySelector<HTMLElement>(".rail")!; return Math.max(0, row.scrollWidth - row.clientWidth); };
    const at = (e: HTMLElement) => Math.min(1, Math.max(0, -e.getBoundingClientRect().top / Math.max(1, e.offsetHeight - innerHeight)));
    let due = 0;
    const move = () => { due = 0; pins.forEach((e) => e.style.setProperty("--p", at(e).toFixed(4))); rails.forEach((r) => { r.querySelector<HTMLElement>(".rail")!.style.transform = r.dataset.on === undefined ? "" : `translateX(${at(r) * Number(r.dataset.far)}px)`; }); };
    const later = () => { due ||= requestAnimationFrame(move); };
    const size = () => { rails.forEach((r) => { r.toggleAttribute("data-on", wide.matches); const d = wide.matches ? far(r) : 0; r.dataset.far = String(d); r.style.height = d ? `${innerHeight + d * PACE}px` : ""; }); move(); };
    const reach = (e: FocusEvent) => { const li = (e.target as HTMLElement).closest<HTMLElement>("[data-rail][data-on] .rail > li"), r = li?.closest<HTMLElement>("[data-rail]"); if (!li || !r) return; const all = [...li.parentElement!.children], x = all.indexOf(li) / (all.length - 1); r.querySelectorAll(".hold, .hold *").forEach((n) => { n.scrollLeft = 0; }); scrollTo(0, r.offsetTop + x * Number(r.dataset.far) * PACE); };
    size(); addEventListener("scroll", later, { passive: true }); addEventListener("resize", size); main.addEventListener("focusin", reach);
    main.querySelectorAll("[data-scene]").forEach((s) => scenes.observe(s));
    const parts = [...main.querySelectorAll<HTMLElement>(REVEAL)].filter((e) => e.getBoundingClientRect().top > innerHeight * .92 && !e.parentElement!.closest("[data-wait]"));
    const counts: ReturnType<typeof setInterval>[] = [];
    const seen = new IntersectionObserver((list) => {
      let i = 0;
      for (const { target, isIntersecting, boundingClientRect } of list) {
        if (!isIntersecting && boundingClientRect.top > 0) continue;
        const el = target as HTMLElement; seen.unobserve(el);
        el.animate([{ opacity: 0, transform: "translateY(38px)" }, { opacity: 1, transform: "none" }], { duration: 850, delay: Math.min(i++ * 80, 480), easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" });
        el.removeAttribute("data-wait");
        const text = el.querySelector("[data-count]")?.firstChild;
        if (text) { const to = Number(text.nodeValue); let n = 0; const t = setInterval(() => { n = Math.min(n + to / 28, to); text.nodeValue = String(Math.round(n)); if (n >= to) clearInterval(t); }, 36); counts.push(t); }
      }
    }, { rootMargin: "0px 0px -9% 0px" });
    parts.forEach((e) => { e.dataset.wait = ""; seen.observe(e); });
    return () => { cancelAnimationFrame(due); removeEventListener("scroll", later); removeEventListener("resize", size); main.removeEventListener("focusin", reach); scenes.disconnect(); seen.disconnect(); counts.forEach(clearInterval); parts.forEach((e) => e.removeAttribute("data-wait")); };
  }, [path]);
  return null;
}

/** The logo as a solid object that turns with the pointer and the scroll. The flat logo stays where 3D isn't available. */
export function Mark3D() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop = () => {}, gone = false;
    (async () => {
      const [T, { SVGLoader }, { RoomEnvironment }] = await Promise.all([import("three"), import("three/examples/jsm/loaders/SVGLoader.js"), import("three/examples/jsm/environments/RoomEnvironment.js")]);
      const el = box.current; if (gone || !el) return;
      const view = new T.WebGLRenderer({ alpha: true, antialias: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 3000);
      view.setPixelRatio(Math.min(devicePixelRatio, 1.75)); view.toneMapping = T.ACESFilmicToneMapping;
      const light = new T.PMREMGenerator(view); scene.environment = light.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
      const shapes = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${MARK}"/></svg>`).paths.flatMap((p) => p.toShapes());
      const solid = new T.ExtrudeGeometry(shapes, { depth: 44, bevelEnabled: true, bevelThickness: 5, bevelSize: 3, bevelSegments: 5, curveSegments: 6 }); solid.center();
      const paint = new T.MeshPhysicalMaterial({ color: 0xc4152f, metalness: .55, roughness: .34, clearcoat: .35, clearcoatRoughness: .3 }), mark = new T.Mesh(solid, paint); mark.scale.set(1, -1, 1); paint.side = T.DoubleSide;
      const turn = new T.Group(); turn.add(mark); scene.add(turn);
      const key = new T.DirectionalLight(0xffffff, 3.2), rim = new T.DirectionalLight(0xff6f85, 4); key.position.set(260, 300, 420); rim.position.set(-400, -80, -120); scene.add(key, rim);
      // Dust around the logo, for depth.
      const spots = new Float32Array(900).map((_, i) => (Math.random() - .5) * [1100, 640, 700][i % 3]!), dust = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(spots, 3)), new T.PointsMaterial({ color: 0xff8fa0, size: 2.2, transparent: true, opacity: .55, depthWrite: false })); scene.add(dust);
      const fit = () => { const w = el.clientWidth, h = el.clientHeight; view.setSize(w, h); cam.aspect = w / h; cam.position.z = 760; cam.updateProjectionMatrix(); };
      const calm = still(), start = performance.now(); let px = 0, py = 0, x = 0, y = 0, frame = 0, on = false;
      const draw = (now: number) => {
        const t = (now - start) / 1000, enter = calm ? 1 : 1 - (1 - Math.min(t / 1.6, 1)) ** 4;
        x += (px - x) * .05; y += (py - y) * .05;
        // Beside the headline at first, then to the middle and closer as the opening is scrolled.
        const pin = el.closest<HTMLElement>("[data-pin]"), p = calm || !pin ? 0 : Number(pin.style.getPropertyValue("--p")) || 0, go = p * p * (3 - 2 * p), high = 2 * Math.tan(Math.PI / 12) * cam.position.z, across = high * cam.aspect, tall = cam.aspect < 1;
        const big = tall ? across * .72 / 299 : Math.min(across * .4 / 299, 1.15);
        turn.scale.setScalar(big * (1 + go * (tall ? 1.1 : 1.5)));
        turn.rotation.set(-.1 + y * .2, .5 + (1 - enter) * -2.6 + x * .4 + (calm ? 0 : Math.sin(t * .6) * .12) - go * 1.05, .02);
        turn.position.set((tall ? 0 : -across * .245) * (1 - go), (tall ? -high * .24 * (1 - go) : 0) + (1 - enter) * -120 + (calm ? 0 : Math.sin(t * .9) * 5), 0);
        key.intensity = 3.2 - Math.min(1, go * 2.4) * 2.8; scene.environmentIntensity = .55 - go * .25; dust.rotation.y = t * .02 + go * .6; view.render(scene, cam);
        if (!calm && on) frame = requestAnimationFrame(draw);
      };
      const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; } };
      const size = new ResizeObserver(() => { fit(); if (calm) draw(start); }), seen = new IntersectionObserver(([e]) => { on = e!.isIntersecting; cancelAnimationFrame(frame); if (on) frame = requestAnimationFrame(draw); });
      el.append(view.domElement); fit(); el.dataset.ready = ""; size.observe(el); seen.observe(el); addEventListener("pointermove", move, { passive: true });
      stop = () => { cancelAnimationFrame(frame); size.disconnect(); seen.disconnect(); removeEventListener("pointermove", move); solid.dispose(); dust.geometry.dispose(); dust.material.dispose(); paint.dispose(); light.dispose(); view.dispose(); view.domElement.remove(); delete el.dataset.ready; };
    })().catch(() => { /* no 3D here: the flat logo is already showing */ });
    return () => { gone = true; stop(); };
  }, []);
  return <div className="solid" ref={box} aria-hidden><svg viewBox="0 0 299 204"><path fill="currentColor" d={MARK} /></svg></div>;
}
