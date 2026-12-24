"use client";
import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { MARK } from "@/lib/mark";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const REVEAL = "h2, .lead, .cards > li, .steps > li, .figures > div, .brands > li, .works > li, .gets > div, .rules > div, .plans > li, .packs > div, .crossed > li, .manifesto strong, .diagnose, .demo, .compare, .photo, figure, .series > div, .piece-card, .faq details, .panel";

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
    return () => { scenes.disconnect(); seen.disconnect(); counts.forEach(clearInterval); parts.forEach((e) => e.removeAttribute("data-wait")); };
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
      const paint = new T.MeshStandardMaterial({ color: 0xcf1f3c, metalness: .45, roughness: .3 }), mark = new T.Mesh(solid, paint); mark.scale.set(1, -1, 1); paint.side = T.DoubleSide;
      const turn = new T.Group(); turn.add(mark); scene.add(turn);
      const key = new T.DirectionalLight(0xffffff, 3.2), rim = new T.DirectionalLight(0xff6f85, 4); key.position.set(260, 300, 420); rim.position.set(-400, -80, -120); scene.add(key, rim);
      const fit = () => { const w = el.clientWidth, h = el.clientHeight; view.setSize(w, h); cam.aspect = w / h; cam.position.z = 640 * Math.max(1, 1.25 / cam.aspect); cam.updateProjectionMatrix(); };
      const calm = still(), start = performance.now(); let px = 0, py = 0, x = 0, y = 0, frame = 0, on = false;
      const draw = (now: number) => {
        const t = (now - start) / 1000, enter = calm ? 1 : 1 - (1 - Math.min(t / 1.6, 1)) ** 4;
        x += (px - x) * .05; y += (py - y) * .05;
        turn.rotation.set(-.12 + y * .22 + scrollY * .0006, .46 + (1 - enter) * -2.6 + x * .4 + (calm ? 0 : Math.sin(t * .6) * .14) + scrollY * .0016, .02);
        turn.position.y = (1 - enter) * -120 + (calm ? 0 : Math.sin(t * .9) * 5); view.render(scene, cam);
        if (!calm && on) frame = requestAnimationFrame(draw);
      };
      const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; } };
      const size = new ResizeObserver(() => { fit(); if (calm) draw(start); }), seen = new IntersectionObserver(([e]) => { on = e!.isIntersecting; cancelAnimationFrame(frame); if (on) frame = requestAnimationFrame(draw); });
      el.append(view.domElement); fit(); el.dataset.ready = ""; size.observe(el); seen.observe(el); addEventListener("pointermove", move, { passive: true });
      stop = () => { cancelAnimationFrame(frame); size.disconnect(); seen.disconnect(); removeEventListener("pointermove", move); solid.dispose(); paint.dispose(); light.dispose(); view.dispose(); view.domElement.remove(); delete el.dataset.ready; };
    })().catch(() => { /* no 3D here: the flat logo is already showing */ });
    return () => { gone = true; stop(); };
  }, []);
  return <div className="solid" ref={box} aria-hidden><svg viewBox="0 0 299 204"><path fill="currentColor" d={MARK} /></svg></div>;
}
