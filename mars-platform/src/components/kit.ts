/* Drawing tools shared by every look. */
export const INK = "#141416", PAPER = "#f6f3ec", NIGHT = "#121214", M = 84;
const FACES = {
  plain: '"Cairo Variable", "IBM Plex Sans Arabic", Tahoma, sans-serif',
  loud: '"Alexandria Variable", "Cairo Variable", Tahoma, sans-serif',
  elegant: '"El Messiri Variable", "Cairo Variable", Tahoma, serif',
};
export type Face = keyof typeof FACES;
export const font = (weight: number, size: number, face: Face = "plain") => `${weight} ${size}px ${FACES[face]}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((n) => { const v = n / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
export const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
export const textOn = (bg: string) => contrast(bg, "#ffffff") >= contrast(bg, INK) ? "#ffffff" : INK;
/** The first brand color that can be seen on this background, or the plain text color. */
export const visible = (bg: string, ...colors: string[]) => colors.find((c) => contrast(bg, c) >= 3) ?? textOn(bg);
/** `t` of the second color over the first. */
export const mix = (a: string, b: string, t: number) => { const [x, y] = [rgb(a), rgb(b)]; return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, "0")).join("")}`; };
export const fade = (hex: string, alpha: number) => `rgba(${rgb(hex).join(",")},${alpha})`;

type C = CanvasRenderingContext2D;
export type Box = { x: number; y: number; w: number; h: number };
export function wrap(c: C, text: string, width: number): string[] {
  const out: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = out.at(-1);
    if (last !== undefined && c.measureText(`${last} ${word}`).width <= width) out[out.length - 1] = `${last} ${word}`;
    else out.push(word);
  }
  return out;
}
/** Fills the box with the picture, cropping what doesn't fit. `shape` draws the outline to keep. */
export function cover(c: C, img: HTMLImageElement, b: Box, shape?: () => void) {
  const k = Math.max(b.w / img.width, b.h / img.height);
  c.save(); c.beginPath(); if (shape) shape(); else c.rect(b.x, b.y, b.w, b.h); c.clip();
  c.drawImage(img, b.x + (b.w - img.width * k) / 2, b.y + (b.h - img.height * k) / 2, img.width * k, img.height * k); c.restore();
}
/** A photo turned into shades of one color, dark enough for white text. */
export function tint(c: C, img: HTMLImageElement, b: Box, color: string) {
  cover(c, img, b);
  c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip();
  c.globalCompositeOperation = "color"; c.fillStyle = color; c.fillRect(b.x, b.y, b.w, b.h);
  c.globalCompositeOperation = "source-over"; c.fillStyle = fade(mix(color, "#000000", 0.55), 0.66); c.fillRect(b.x, b.y, b.w, b.h);
  c.restore();
}
export const fill = (c: C, color: string | CanvasGradient, b: Box, r = 0) => { c.fillStyle = color; c.beginPath(); if (r) c.roundRect(b.x, b.y, b.w, b.h, r); else c.rect(b.x, b.y, b.w, b.h); c.fill(); };
export const disc = (c: C, color: string, x: number, y: number, r: number) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
export const rule = (c: C, color: string, x1: number, x2: number, y: number, thick = 2) => { c.fillStyle = color; c.fillRect(Math.min(x1, x2), y, Math.abs(x2 - x1), thick); };

type Words = { big: string; title: string; lines: string[] };
export type Look = {
  face?: Face; weight?: number; max?: number; align?: "right" | "center"; at?: "top" | "middle" | "bottom"; lead?: number; rows?: number;
  ink: string; accent: string; soft?: string; marks?: "number" | "dot" | "rule" | "none"; bigBy?: number;
};
/** Writes the words at the biggest size that fits the box, and returns where they start and end. */
export function write(c: C, s: Words, b: Box, o: Look): { top: number; end: number } {
  const face = o.face ?? "plain", weight = o.weight ?? 800, lead = o.lead ?? 1.36, center = o.align === "center", big = s.big.trim();
  const marks = s.lines.length > 1 && !center ? o.marks ?? "number" : "none", indent = marks === "number" ? 80 : marks === "dot" ? 44 : 0, gap = marks === "none" ? 6 : 26;
  const right = center ? b.x + b.w / 2 : b.x + b.w;
  let size = o.max ?? 116, lineSize = 0, bigSize = 0, height = 0, title: string[] = [], lines: string[][] = [];
  for (; size >= 30; size -= 3) {
    lineSize = Math.max(24, Math.min(46, size * 0.55));
    c.font = font(weight, size, face); title = wrap(c, s.title, b.w);
    let wide = title.some((l) => c.measureText(l).width > b.w);
    c.font = font(500, lineSize); lines = s.lines.map((l) => wrap(c, l, b.w - indent)); wide ||= lines.flat().some((l) => c.measureText(l).width > b.w - indent);
    bigSize = 0;
    if (big) { bigSize = size * (o.bigBy ?? 2.4); c.font = font(900, bigSize, face === "elegant" ? "elegant" : "loud"); bigSize = Math.min(bigSize, (bigSize * b.w) / c.measureText(big).width); }
    height = bigSize * 1.15 + title.length * size * lead + (lines.length ? 30 : 0) + lines.reduce((n, l) => n + l.length * lineSize * 1.55 + gap, 0);
    if (!wide && height <= b.h && title.length <= (o.rows ?? 4)) break;
  }
  const top = o.at === "top" ? b.y : o.at === "bottom" ? b.y + b.h - height : b.y + Math.max(0, (b.h - height) / 2);
  let y = Math.max(b.y, top);
  c.textAlign = center ? "center" : "right";
  if (big) { c.font = font(900, bigSize, face === "elegant" ? "elegant" : "loud"); c.fillStyle = o.accent; c.fillText(big, right, y + bigSize * 0.92); y += bigSize * 1.15; }
  c.font = font(weight, size, face); c.fillStyle = o.ink;
  for (const l of title) { y += size * lead; c.fillText(l, right, y - size * (lead - 1)); }
  if (lines.length) y += 30;
  lines.forEach((l, i) => {
    const middle = y + lineSize * 0.78;
    if (marks === "number") {
      disc(c, o.accent, right - 27, middle, 27); c.fillStyle = textOn(o.accent); c.font = font(800, 30); c.textAlign = "center"; c.fillText(String(i + 1), right - 27, middle + 11); c.textAlign = "right";
    } else if (marks === "dot") { c.fillStyle = o.accent; c.fillRect(right - 18, middle - 9, 18, 18); }
    else if (marks === "rule" && i) rule(c, fade(o.ink, 0.25), b.x, b.x + b.w, y - 15);
    c.fillStyle = o.soft ?? o.ink; c.font = font(500, lineSize);
    for (const row of l) { y += lineSize * 1.55; c.fillText(row, right - indent, y - lineSize * 0.42); }
    y += gap;
  });
  c.textAlign = "right";
  return { top, end: y };
}
export function button(c: C, text: string, x: number, bottom: number, color: string, o: { align?: "right" | "center"; max?: number; r?: number } = {}) {
  c.font = font(800, 40); const w = Math.min(o.max ?? 900, c.measureText(text).width + 88), left = o.align === "center" ? x - w / 2 : x - w;
  fill(c, color, { x: left, y: bottom - 92, w, h: 92 }, o.r ?? 46);
  c.fillStyle = textOn(color); c.textAlign = "center"; c.fillText(text, left + w / 2, bottom - 32, w - 40); c.textAlign = "right";
}
