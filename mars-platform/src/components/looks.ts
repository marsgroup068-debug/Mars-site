import type { Design } from "@/lib/schemas";
import type { TemplateKey } from "@/lib/templates";
import { button, cover, disc, fade, fill, font, INK, M, mix, NIGHT, PAPER, rule, textOn, tint, visible, wrap, write, type Box } from "./kit";

/* The ready-made looks. Each one draws any slide, with or without a photo, in the client's two colors. */

export type Sheet = {
  c: CanvasRenderingContext2D; W: number; H: number; tall: boolean; top: number; bottom: number; design: Design; slide: Design["slides"][number]; index: number; total: number;
  main: string; second: string; name: string; photo: HTMLImageElement | null; logo: HTMLImageElement | null; cta: string;
};
function palette({ design, main, second }: Sheet) {
  const ground = design.style === "color" ? main : design.style === "dark" ? NIGHT : PAPER, ink = textOn(ground);
  return { ground, ink, accent: design.style === "light" ? visible(ground, main, second) : visible(ground, second, main), panel: mix(ground, ink, 0.09), quiet: mix(ground, ink, 0.72) };
}
/** The client's logo on a white plate, or the name in words. Returns its width. */
function mark(s: Sheet, x: number, y: number, ink: string, align: "right" | "center" | "left" = "right"): number {
  const { c, logo } = s;
  if (logo) {
    const k = Math.min(220 / logo.width, 76 / logo.height), w = logo.width * k, h = logo.height * k, left = align === "right" ? x - w - 40 : align === "center" ? x - w / 2 - 20 : x;
    fill(c, "#ffffff", { x: left, y, w: w + 40, h: h + 28 }, 14); c.drawImage(logo, left + 20, y + 14, w, h);
    return w + 40;
  }
  c.font = font(800, 38); c.fillStyle = ink; c.textAlign = align; c.fillText(s.name, x, y + 44, 620); const w = Math.min(620, c.measureText(s.name).width); c.textAlign = "right";
  return w;
}
function count(s: Sheet, x: number, y: number, ink: string, align: "left" | "center" = "left") {
  if (s.total < 2) return;
  const { c } = s; c.save(); c.direction = "ltr"; c.font = font(700, 32); c.textAlign = align; c.fillStyle = ink; c.fillText(`${s.index + 1}/${s.total}`, x, y + 42); c.restore();
}
const area = (s: Sheet, from = 150, foot = 130): Box => ({ x: M, y: s.top + from, w: s.W - 2 * M, h: s.bottom - (s.cta ? foot : 20) - s.top - from });
const all = (s: Sheet): Box => ({ x: 0, y: 0, w: s.W, h: s.H });

const magazine = (s: Sheet) => {
  const { c, W, H, top, bottom, slide, photo } = s, p = palette(s);
  fill(c, p.ground, all(s)); mark(s, W - M, top, p.ink); count(s, M, top, p.ink);
  rule(c, p.ink, M, W - M, top + 122, 3);
  const foot = bottom - (s.cta ? 130 : 0);
  if (photo) {
    const t = write(c, { ...slide, lines: [] }, { x: M, y: top + 150, w: W - 2 * M, h: (foot - top) * 0.34 }, { face: "elegant", weight: 700, max: slide.lines.length ? 100 : 132, lead: 1.3, at: "top", ink: p.ink, accent: p.accent, bigBy: 1.5 });
    const lines = slide.lines.length ? Math.min((foot - top) * 0.36, 30 + slide.lines.length * 74) : 0, y = t.end + 40;
    cover(c, photo, { x: 0, y, w: W - M, h: foot - lines - y - (s.cta ? 20 : 0) });
    fill(c, p.accent, { x: W - M, y, w: 14, h: foot - lines - y - (s.cta ? 20 : 0) });
    if (lines) write(c, { big: "", title: "", lines: slide.lines }, { x: M, y: foot - lines, w: W - 2 * M, h: lines }, { max: 66, ink: p.ink, soft: p.quiet, accent: p.accent, marks: "rule" });
  } else {
    fill(c, p.accent, { x: W - M - 150, y: top + 122, w: 150, h: 16 });
    write(c, slide, { x: M, y: top + 190, w: W - 2 * M, h: foot - top - 210 }, { face: "elegant", weight: 700, max: 150, lead: 1.26, at: s.index ? "middle" : "top", ink: p.ink, soft: p.quiet, accent: p.accent, marks: "rule", bigBy: 2 });
  }
  if (s.cta) { rule(c, p.ink, M, W - M, bottom - 104, 3); c.font = font(800, 42); c.fillStyle = p.accent; c.fillText(s.cta, W - M, bottom - 28); c.strokeStyle = p.accent; c.lineWidth = 6; c.beginPath(); c.moveTo(M + 90, bottom - 44); c.lineTo(M + 4, bottom - 44); c.moveTo(M + 28, bottom - 68); c.lineTo(M + 4, bottom - 44); c.lineTo(M + 28, bottom - 20); c.stroke(); }
};

const poster = (s: Sheet) => {
  const { c, W, H, top, bottom, slide, photo } = s, p = palette(s);
  let { ground, ink, accent } = p;
  if (photo) { tint(c, photo, all(s), s.main); ground = mix(s.main, "#000000", 0.6); ink = "#ffffff"; accent = visible(ground, s.second, s.main); } else fill(c, ground, all(s));
  const band = s.cta ? H - (s.tall ? 330 : 0) - 150 : 0;
  if (!photo) { c.save(); c.translate(0, H); c.rotate(-Math.PI / 4); fill(c, mix(ground, ink, 0.07), { x: -900, y: -250, w: 2400, h: 170 }); fill(c, mix(ground, ink, 0.07), { x: -900, y: -30, w: 2400, h: 60 }); c.restore(); }
  mark(s, W - M, top, ink); count(s, M, top, ink);
  write(c, slide, { x: M - 14, y: top + 150, w: W - 2 * M + 28, h: (band || bottom) - 50 - top - 150 }, { face: "loud", weight: 850, max: 196, lead: 1.36, rows: 5, at: s.index ? "middle" : "top", ink, accent, marks: "dot", bigBy: 1.7 });
  if (band) { fill(c, accent, { x: 0, y: band, w: W, h: 150 }); c.fillStyle = textOn(accent); c.font = font(800, 52, "loud"); c.textAlign = "center"; c.fillText(s.cta, W / 2, band + 94, W - 2 * M); c.textAlign = "right"; }
};

const arch = (s: Sheet) => {
  const { c, W, top, bottom, slide, photo } = s, p = palette(s), x = W / 2, w = 560, y = top + 140, h = (bottom - top) * 0.44, r = w / 2;
  const line = (grow: number) => { c.moveTo(x - r - grow, y + h); c.lineTo(x - r - grow, y + r); c.arc(x, y + r, r + grow, Math.PI, 0); c.lineTo(x + r + grow, y + h); };
  fill(c, p.ground, all(s)); mark(s, x, top, p.ink, "center"); count(s, M, top, p.ink);
  c.strokeStyle = p.accent; c.lineWidth = 3; c.beginPath(); line(26); c.stroke();
  const inside = photo ? null : mix(p.ground, p.accent, s.design.style === "light" ? 0.16 : 0.26);
  if (photo) cover(c, photo, { x: x - r, y, w, h }, () => { line(0); c.closePath(); });
  else {
    c.fillStyle = inside!; c.beginPath(); line(0); c.fill();
    if (slide.big) write(c, { big: slide.big, title: "", lines: [] }, { x: x - r + 40, y: y + 60, w: w - 80, h: h - 80 }, { face: "elegant", align: "center", max: 150, bigBy: 2, ink: p.ink, accent: visible(inside!, p.accent, p.ink) });
    else { c.save(); c.beginPath(); line(0); c.clip(); disc(c, p.accent, x, y + h * 0.55, 130); for (let i = 0; i < 4; i++) { c.strokeStyle = fade(p.ink, 0.35); c.lineWidth = 3; c.beginPath(); c.ellipse(x, y + h + 130 - i * 46, 420, 190, 0, 0, Math.PI * 2); c.stroke(); } c.restore(); }
  }
  rule(c, p.accent, x - r - 70, x + r + 70, y + h, 4);
  const from = y + h + 36;
  write(c, { ...slide, big: photo ? slide.big : "" }, { x: M, y: from, w: W - 2 * M, h: bottom - (s.cta ? 122 : 0) - from }, { face: "elegant", weight: 700, align: "center", max: 104, lead: 1.3, ink: p.ink, soft: p.quiet, accent: p.accent, bigBy: 1.5 });
  if (s.cta) button(c, s.cta, x, bottom, p.accent, { align: "center" });
};

const star = (c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) => { c.fillStyle = color; for (const a of [0, Math.PI / 4]) { c.save(); c.translate(x, y); c.rotate(a); c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); } };
const frame = (s: Sheet) => {
  const { c, W, H, top, bottom, slide, photo } = s, p = palette(s), x = W / 2;
  let { ink, accent, quiet, ground } = p;
  if (photo) { tint(c, photo, all(s), s.main); ink = quiet = "#ffffff"; ground = mix(s.main, "#000000", 0.6); accent = visible(ground, s.second, s.main); } else fill(c, ground, all(s));
  const f = { x: 48, y: s.tall ? top - 60 : 48, w: W - 96, h: s.tall ? bottom - top + 120 : H - 96 };
  c.strokeStyle = accent; c.lineWidth = 4; c.strokeRect(f.x, f.y, f.w, f.h); c.lineWidth = 1.5; c.strokeRect(f.x + 18, f.y + 18, f.w - 36, f.h - 36);
  for (const [a, b] of [[f.x, f.y], [f.x + f.w, f.y], [f.x, f.y + f.h], [f.x + f.w, f.y + f.h]] as const) { star(c, a, b, 20, accent); disc(c, ground, a, b, 9); }
  const t0 = f.y + 70, b0 = f.y + f.h - 76;
  mark(s, x, t0, ink, "center"); if (s.total > 1) count(s, x, b0 - 46, ink, "center");
  const foot = s.cta ? 150 + (s.total > 1 ? 50 : 0) : s.total > 1 ? 80 : 20;
  const t = write(c, slide, { x: M + 46, y: t0 + 210, w: W - 2 * M - 92, h: b0 - foot - t0 - 210 }, { face: "elegant", weight: 700, align: "center", max: 122, lead: 1.34, ink, soft: quiet, accent });
  const d = Math.max(t0 + 168, t.top - 44); rule(c, accent, x - 130, x - 30, d); rule(c, accent, x + 30, x + 130, d); star(c, x, d + 1, 10, accent);
  if (s.cta) button(c, s.cta, x, b0 - (s.total > 1 ? 60 : 0), accent, { align: "center", r: 6, max: f.w - 100 });
};

const quote = (s: Sheet) => {
  const { c, W, top, bottom, slide, photo } = s, p = palette(s);
  fill(c, p.ground, all(s));
  const q = (x: number, y: number) => { for (const d of [0, 150]) { disc(c, p.accent, x - 56 - d, y + 56, 56); c.beginPath(); c.moveTo(x - d, y + 56); c.quadraticCurveTo(x - d, y + 170, x - 104 - d, y + 186); c.quadraticCurveTo(x - 50 - d, y + 140, x - 60 - d, y + 90); c.fillStyle = p.accent; c.fill(); } };
  q(W - M, top + 20); count(s, M, top, p.ink);
  const row = 170, foot = bottom - row - (s.cta ? 120 : 0);
  write(c, slide, { x: M, y: top + 250, w: W - 2 * M, h: foot - 40 - top - 250 }, { face: "elegant", weight: 700, max: 128, lead: 1.42, rows: 6, at: "top", ink: p.ink, soft: p.quiet, accent: p.accent });
  rule(c, fade(p.ink, 0.3), M, W - M, foot);
  if (photo) { cover(c, photo, { x: W - M - 130, y: foot + 24, w: 130, h: 130 }, () => c.arc(W - M - 65, foot + 89, 65, 0, Math.PI * 2)); mark(s, W - M - 160, foot + 42, p.ink); } else mark(s, W - M, foot + 36, p.ink);
  if (s.cta) button(c, s.cta, W - M, bottom, p.accent);
};

const number = (s: Sheet) => {
  const { c, W, H, top, bottom, slide, photo } = s, p = palette(s), cut = s.tall ? H * 0.5 : H * 0.54, block = visible(p.ground, s.design.style === "color" ? s.second : s.main, s.second);
  fill(c, p.ground, all(s));
  const b = { x: 0, y: 0, w: W, h: cut }; if (photo) tint(c, photo, b, s.main); else { fill(c, block, b); c.save(); c.beginPath(); c.rect(0, 0, W, cut); c.clip(); c.strokeStyle = fade(textOn(block), 0.16); c.lineWidth = 3; for (let r = 120; r < 900; r += 90) { c.beginPath(); c.arc(0, cut, r, 0, Math.PI * 2); c.stroke(); } c.restore(); }
  const on = photo ? "#ffffff" : textOn(block);
  mark(s, W - M, top, on); count(s, M, top, on);
  if (slide.big) {
    let size = 620; c.font = font(900, size, "loud"); size = Math.min(size, size * (W - 2 * M) / c.measureText(slide.big).width, (cut - top - 120) * 1.12);
    c.font = font(900, size, "loud"); c.fillStyle = on; c.textAlign = "right"; c.fillText(slide.big, W - M, cut - size * 0.1);
  } else write(c, { big: "", title: slide.title, lines: [] }, { x: M, y: top + 140, w: W - 2 * M, h: cut - top - 190 }, { face: "loud", max: 124, lead: 1.38, at: "bottom", ink: on, accent: on });
  if (slide.big || slide.lines.length) write(c, { big: "", title: slide.big ? slide.title : "", lines: slide.lines }, { x: M, y: cut + 50, w: W - 2 * M, h: bottom - (s.cta ? 124 : 0) - cut - 60 }, { face: "loud", weight: 800, max: 92, at: "top", ink: p.ink, soft: p.quiet, accent: p.accent, marks: "dot" });
  if (s.cta) button(c, s.cta, W - M, bottom, p.accent, { r: 12 });
};

const cards = (s: Sheet) => {
  const { c, W, top, bottom, slide, photo } = s, p = palette(s), n = slide.lines.length;
  fill(c, p.ground, all(s));
  const cap = photo ? top + (bottom - top) * 0.27 : 0;
  if (photo) cover(c, photo, { x: 0, y: 0, w: W, h: cap });
  const chip = photo ? "#ffffff" : p.ink; if (photo) { const g = c.createLinearGradient(0, 0, 0, cap); g.addColorStop(0, "rgba(0,0,0,.55)"); g.addColorStop(1, "rgba(0,0,0,.1)"); fill(c, g, { x: 0, y: 0, w: W, h: cap }); }
  mark(s, W - M, top, chip); count(s, M, top, chip);
  const from = photo ? cap + 40 : top + 150, foot = bottom - (s.cta ? 122 : 0);
  if (n < 2) { write(c, slide, { x: M, y: from, w: W - 2 * M, h: foot - from }, { face: "loud", max: 124, lead: 1.38, ink: p.ink, soft: p.quiet, accent: p.accent }); if (s.cta) button(c, s.cta, W - M, bottom, p.accent, { r: 18 }); return; }
  const t = write(c, { ...slide, lines: [] }, { x: M, y: from, w: W - 2 * M, h: (foot - from) * 0.36 }, { face: "loud", max: 92, lead: 1.38, at: "top", ink: p.ink, accent: p.accent, bigBy: 1.4 });
  const y0 = t.end + 30, gap = 20, h = Math.min(210, (foot - 20 - y0 - gap * (n - 1)) / n);
  slide.lines.forEach((l, i) => {
    const y = y0 + i * (h + gap); fill(c, p.panel, { x: M, y, w: W - 2 * M, h }, 24); fill(c, p.accent, { x: W - M - 110, y, w: 110, h }, 24); fill(c, p.accent, { x: W - M - 110, y, w: 40, h });
    c.fillStyle = textOn(p.accent); c.font = font(900, 58, "loud"); c.textAlign = "center"; c.fillText(String(i + 1), W - M - 55, y + h / 2 + 21); c.textAlign = "right";
    let size = 46, rows: string[] = []; for (; size > 26; size -= 2) { c.font = font(700, size); rows = wrap(c, l, W - 2 * M - 180); if (rows.length * size * 1.45 <= h - 24) break; }
    c.fillStyle = p.ink; rows.forEach((row, k) => c.fillText(row, W - M - 144, y + h / 2 + size * 0.34 + (k - (rows.length - 1) / 2) * size * 1.45));
  });
  if (s.cta) button(c, s.cta, W - M, bottom, p.accent, { r: 18 });
};

const split = (s: Sheet) => {
  const { c, W, H, top, bottom, slide, photo } = s, p = palette(s), cut = Math.round(W * 0.41), side = { x: 0, y: 0, w: cut, h: H };
  fill(c, p.ground, all(s));
  if (photo) cover(c, photo, side); else {
    fill(c, p.accent, side); c.save(); c.beginPath(); c.rect(0, 0, cut, H); c.clip(); const on = textOn(p.accent);
    for (let y = 0, i = 0; y < H; y += cut / 2, i++) for (let k = 0; k < 2; k++) { c.fillStyle = fade(on, (i + k) % 3 ? 0.12 : 0.26); c.beginPath(); c.moveTo((k * cut) / 2, y); c.arc(k * cut / 2, y, cut / 2, 0, Math.PI / 2); c.closePath(); c.fill(); }
    c.restore();
  }
  fill(c, p.accent, { x: cut, y: 0, w: 10, h: H });
  mark(s, W - 64, top, p.ink);
  if (s.total > 1) count(s, cut + 50, bottom - 50, p.ink);
  write(c, slide, { x: cut + 54, y: top + 150, w: W - 64 - cut - 54, h: bottom - (s.cta || s.total > 1 ? 130 : 20) - top - 150 }, { face: "loud", max: 94, lead: 1.38, rows: 6, ink: p.ink, soft: p.quiet, accent: p.accent, marks: "dot", bigBy: 2.2 });
  if (s.cta) button(c, s.cta, W - 64, bottom, p.accent, { max: W - 64 - cut - 54, r: 12 });
};

const blocks = (s: Sheet) => {
  const { c, W, H, top, bottom, slide, photo } = s, p = palette(s), u = W / 4, rows = s.tall ? 4 : 2, y0 = s.tall ? 0 : 0;
  fill(c, p.ground, all(s));
  let seed = [...slide.title + s.index].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7); const next = (n: number) => { seed = (seed * 1103515245 + 12345) >>> 0; return (seed >>> 16) % n; };
  const tones = [s.main, s.second, p.ink, mix(p.ground, p.ink, 0.14), mix(s.second, "#ffffff", 0.45)].filter((t) => t !== p.ground);
  for (let r = 0; r < rows; r++) for (let k = 0; k < 4; k++) {
    if (photo && k < 2 && r < 2) continue;
    const x = k * u, y = y0 + r * u, a = tones[(r + k + next(2)) % tones.length]!, b = tones.filter((t) => t !== a)[next(tones.length - 1)]!, kind = next(5), turn = next(4);
    fill(c, a, { x, y, w: u + 1, h: u + 1 }); c.save(); c.translate(x + u / 2, y + u / 2); c.rotate(turn * Math.PI / 2); c.fillStyle = b; c.beginPath();
    if (kind === 0) { c.moveTo(-u / 2, -u / 2); c.arc(-u / 2, -u / 2, u, 0, Math.PI / 2); } else if (kind === 1) c.arc(0, 0, u * 0.32, 0, Math.PI * 2); else if (kind === 2) c.arc(0, -u / 2, u / 2, 0, Math.PI);
    else if (kind === 3) { c.moveTo(-u / 2, -u / 2); c.lineTo(u / 2, u / 2); c.lineTo(-u / 2, u / 2); } else for (let i = 0; i < 3; i++) c.rect(-u / 2, -u / 2 + (i * u) / 3, u, u / 6);
    c.fill(); c.restore();
  }
  if (photo) cover(c, photo, { x: 0, y: y0, w: 2 * u, h: 2 * u });
  const from = y0 + rows * u + 36, foot = s.tall ? bottom : bottom;
  if (!s.cta) { mark(s, W - M, foot - 100, p.ink); count(s, M, foot - 90, p.ink); } else { mark(s, M, foot - 98, p.ink, "left"); button(c, s.cta, W - M, foot, p.accent, { r: 0, max: 560 }); }
  write(c, slide, { x: M, y: from, w: W - 2 * M, h: foot - 130 - from }, { face: "loud", max: 108, lead: 1.38, ink: p.ink, soft: p.quiet, accent: p.accent, marks: "dot", bigBy: 1.8 });
};

const gradient = (s: Sheet) => {
  const { c, W, H, top, bottom, slide, photo } = s, light = s.design.style === "light", base = light ? "#ffffff" : mix(s.main, "#000000", s.design.style === "dark" ? 0.78 : 0.35);
  fill(c, base, all(s));
  for (const [x, y, r, color, a] of [[W * 0.95, H * 0.1, 820, s.main, light ? 0.45 : 0.95], [0, H * 0.45, 760, s.second, light ? 0.45 : 0.6], [W * 0.8, H, 760, mix(s.main, s.second, 0.5), light ? 0.4 : 0.75]] as const) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, fade(color, a)); g.addColorStop(1, fade(color, 0)); fill(c, g, all(s)); }
  const card = { x: 60, y: top + 130, w: W - 120, h: bottom - top - 130 }, ink = light ? INK : "#ffffff";
  mark(s, W - M, top, ink); count(s, M, top, ink);
  // The card is solid enough for its text to be read over any of the colors behind it
  const plate = light ? "#ffffff" : mix(s.main, "#000000", 0.72); fill(c, fade(plate, light ? 0.82 : 0.66), card, 44); c.strokeStyle = fade(light ? s.main : "#ffffff", 0.3); c.lineWidth = 2; c.beginPath(); c.roundRect(card.x, card.y, card.w, card.h, 44); c.stroke();
  let y = card.y + 44; if (photo) { const h = card.h * 0.4; cover(c, photo, { x: card.x + 28, y: card.y + 28, w: card.w - 56, h }, () => c.roundRect(card.x + 28, card.y + 28, card.w - 56, h, 28)); y = card.y + 28 + h + 30; }
  const accent = visible(plate, light ? s.main : s.second, s.second, s.main), foot = card.y + card.h - 48;
  write(c, slide, { x: card.x + 56, y, w: card.w - 112, h: foot - (s.cta ? 120 : 0) - y }, { face: "loud", max: 114, lead: 1.38, ink, soft: mix(plate, ink, 0.8), accent });
  if (s.cta) button(c, s.cta, card.x + card.w - 56, foot, accent);
};

const ticket = (s: Sheet) => {
  const { c, W, top, bottom, slide, photo } = s, p = palette(s);
  let ink = p.ink; if (photo) { tint(c, photo, all(s), s.main); ink = "#ffffff"; } else { fill(c, p.ground, all(s)); c.save(); c.globalAlpha = 0.5; for (let i = 0; i < 24; i++) { c.save(); c.translate(W / 2, s.H / 2); c.rotate((i * Math.PI) / 12); c.fillStyle = p.panel; c.beginPath(); c.moveTo(0, 0); c.lineTo(1400, -92); c.lineTo(1400, 92); c.fill(); c.restore(); } c.restore(); }
  mark(s, W / 2, top, ink, "center");
  const t = { x: 84, y: top + 150, w: W - 168, h: bottom - top - 160 }, paper = s.design.style === "light" ? s.main : "#ffffff", on = textOn(paper), tear = t.y + t.h * (slide.lines.length > 2 ? 0.5 : 0.66), hot = visible(paper, s.design.style === "light" ? s.second : s.main, s.second);
  c.save(); c.shadowColor = "rgba(0,0,0,.28)"; c.shadowBlur = 50 * c.getTransform().a; c.shadowOffsetY = 18 * c.getTransform().a; c.fillStyle = paper; c.beginPath();
  const { x, y, w, h } = t, r = 36, n = 38;
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.lineTo(x + w, tear - n); c.arc(x + w, tear, n, -Math.PI / 2, Math.PI / 2, true); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.lineTo(x, tear + n); c.arc(x, tear, n, Math.PI / 2, -Math.PI / 2, true); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill(); c.restore();
  c.save(); c.strokeStyle = fade(on, 0.4); c.lineWidth = 4; c.setLineDash([16, 14]); c.beginPath(); c.moveTo(x + 64, tear); c.lineTo(x + w - 64, tear); c.stroke(); c.restore();
  write(c, { ...slide, lines: [] }, { x: x + 50, y: y + 44, w: w - 100, h: tear - y - 80 }, { face: "loud", align: "center", max: 96, lead: 1.38, ink: on, accent: hot, bigBy: 3.4 });
  write(c, { big: "", title: "", lines: slide.lines }, { x: x + 50, y: tear + 26, w: w - 100, h: y + h - tear - 50 - (s.cta ? 120 : 0) }, { align: "center", max: 76, ink: on, soft: mix(paper, on, 0.8), accent: hot });
  if (s.cta) button(c, s.cta, W / 2, y + h - 40, hot, { align: "center", max: w - 100 });
};

const chat = (s: Sheet) => {
  const { c, W, top, bottom, slide, photo } = s, p = palette(s);
  let ink = p.ink; if (photo) { tint(c, photo, all(s), s.main); ink = "#ffffff"; } else { fill(c, p.ground, all(s)); for (let x = 40; x < W; x += 72) for (let y = 40; y < s.H; y += 72) disc(c, fade(p.ink, 0.07), x, y, 5); }
  mark(s, W - M, top, ink); count(s, M, top, ink);
  const from = top + 160, foot = bottom - (s.cta ? 126 : 0), w = W - 2 * M - 110, ask = p.ground === PAPER && !photo ? "#ffffff" : mix(p.ground, "#ffffff", photo ? 1 : 0.9), say = photo ? s.main : p.accent;
  const texts = [[slide.big, slide.title].filter(Boolean).join(" "), ...slide.lines];
  let size = 88, set: { rows: string[]; w: number; h: number; f: number }[] = [], height = 0;
  for (; size >= 34; size -= 2) {
    set = texts.map((t, i) => { const f = i ? Math.max(30, Math.min(50, size * 0.62)) : size; c.font = font(i ? 600 : 800, f, i ? "plain" : "loud"); const rows = wrap(c, t, w - 96); return { rows, f, w: Math.max(...rows.map((l) => c.measureText(l).width), 90) + 96, h: rows.length * f * 1.45 + 52 }; });
    height = set.reduce((n, b) => n + b.h + 30, -30); if (height <= foot - from && set.every((b) => b.w <= w + 2)) break;
  }
  let y = from + Math.max(0, (foot - from - height) / 2);
  set.forEach((b, i) => {
    const color = i ? say : ask, x = i ? M : W - M - b.w; c.save(); if (!i) { c.shadowColor = "rgba(0,0,0,.16)"; c.shadowBlur = 24; } fill(c, color, { x, y, w: b.w, h: b.h }, 40); c.restore();
    fill(c, color, i ? { x, y: y + b.h - 40, w: 40, h: 40 } : { x: x + b.w - 40, y, w: 40, h: 40 }, 6);
    c.fillStyle = textOn(color); c.font = font(i ? 600 : 800, b.f, i ? "plain" : "loud"); b.rows.forEach((row, k) => c.fillText(row, x + b.w - 48, y + 26 + (k + 1) * b.f * 1.45 - b.f * 0.42)); y += b.h + 30;
  });
  if (s.cta) button(c, s.cta, W - M, bottom, visible(photo ? mix(s.main, "#000000", 0.6) : p.ground, s.design.style === "light" ? INK : "#ffffff", INK));
};

export const LOOKS: Record<Exclude<TemplateKey, "classic">, (s: Sheet) => void> = { magazine, poster, arch, frame, quote, number, cards, split, blocks, gradient, ticket, chat };
