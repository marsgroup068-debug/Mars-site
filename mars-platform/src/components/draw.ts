import type { Design } from "@/lib/schemas";

/* Draws a design from its words and the client's brand. The preview and the downloaded file come from the same code.
   Canvas is used because the browser shapes Arabic and mixed numbers correctly on it. */

export type BrandLook = { name: string; colors: string[]; logo?: string; photos: { id: string; note: string }[] };
export const src = (id: string) => `/api/media/${id}`;
export const DEFAULT_COLORS = ["#1f3a5f", "#e8a33d"];
export const sizeOf = (format: string): [number, number] => format === "ريل" || format === "ستوري" ? [1080, 1920] : [1080, 1350];

const FONT = '"Cairo Variable", "IBM Plex Sans Arabic", Tahoma, sans-serif', INK = "#141416", M = 84;
const font = (weight: number, size: number) => `${weight} ${size}px ${FONT}`;

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
const textOn = (bg: string) => contrast(bg, "#ffffff") >= contrast(bg, INK) ? "#ffffff" : INK;
/** The first brand color that can be seen on this background, or the plain text color. */
const visible = (bg: string, ...colors: string[]) => colors.find((c) => contrast(bg, c) >= 3) ?? textOn(bg);

const images = new Map<string, Promise<HTMLImageElement | null>>();
function load(url: string): Promise<HTMLImageElement | null> {
  if (!images.has(url)) images.set(url, new Promise((done) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => { images.delete(url); done(null); }; i.src = url; }));
  return images.get(url)!;
}
function wrap(c: CanvasRenderingContext2D, text: string, width: number): string[] {
  const out: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = out.at(-1);
    if (last !== undefined && c.measureText(`${last} ${word}`).width <= width) out[out.length - 1] = `${last} ${word}`;
    else out.push(word);
  }
  return out;
}
function cover(c: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const k = Math.max(w / img.width, h / img.height);
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  c.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k); c.restore();
}

export async function draw(canvas: HTMLCanvasElement, design: Design, format: string, brand: BrandLook, index: number, scale: number) {
  const [W, H] = sizeOf(format), slide = design.slides[index], total = design.slides.length;
  if (!slide) return;
  const [main, second] = brand.colors.length === 2 ? brand.colors as [string, string] : DEFAULT_COLORS as [string, string];
  const photoId = index === 0 && brand.photos.some((p) => p.id === design.photo) ? design.photo : null;
  const words = [slide.title, slide.big, ...slide.lines, design.cta, brand.name].join(" ");
  const [photo, logo] = await Promise.all([photoId ? load(src(photoId)) : null, brand.logo ? load(src(brand.logo)) : null,
    document.fonts.load(font(800, 60), words).catch(() => {}), document.fonts.load(font(500, 40), words).catch(() => {})]);

  canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
  const c = canvas.getContext("2d")!;
  c.scale(scale, scale); c.direction = "rtl"; c.textAlign = "right"; c.textBaseline = "alphabetic";
  const tall = H > 1500, top = tall ? 300 : 72, bottom = tall ? H - 330 : H - 72; // reels are cropped in the grid and covered by buttons

  // Background
  const bg = design.style === "color" ? main : design.style === "dark" ? INK : "#f6f4ef";
  const split = photo && design.style === "light";
  const cut = tall ? H * 0.52 : H * 0.5;
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  if (photo && split) cover(c, photo, W, cut);
  else if (photo) {
    cover(c, photo, W, H);
    const shade = c.createLinearGradient(0, H * 0.2, 0, H * 0.8);
    shade.addColorStop(0, "rgba(10,10,12,.12)"); shade.addColorStop(1, "rgba(10,10,12,.88)");
    c.fillStyle = shade; c.fillRect(0, 0, W, H);
  } else {
    c.fillStyle = design.style === "light" ? main : second;
    c.globalAlpha = design.style === "color" ? 0.22 : 1;
    c.beginPath(); c.arc(0, H, design.style === "color" ? 460 : 190, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  }
  const onPhoto = photo && !split, ground = onPhoto ? "#17171a" : bg;
  const ink = onPhoto ? "#ffffff" : textOn(bg), accent = design.style === "color" && !onPhoto ? visible(ground, second) : visible(ground, main, second);

  // Logo on a white plate, so it can be read on any background
  let nameShown = false;
  if (logo) {
    const k = Math.min(230 / logo.width, 84 / logo.height), w = logo.width * k, h = logo.height * k;
    c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(W - M - w - 44, top, w + 44, h + 32, 14); c.fill();
    c.drawImage(logo, W - M - w - 22, top + 16, w, h);
  } else {
    c.font = font(800, 40); c.fillStyle = split ? "#ffffff" : ink; nameShown = true;
    if (split) { const w = c.measureText(brand.name).width; c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(W - M - w - 44, top - 6, w + 44, 72, 14); c.fill(); c.fillStyle = INK; c.fillText(brand.name, W - M - 22, top + 44); }
    else c.fillText(brand.name, W - M, top + 40, W - 2 * M - 120);
  }
  if (total > 1) { c.font = font(700, 34); c.textAlign = "left"; c.direction = "ltr"; c.fillStyle = split ? "#ffffff" : ink; c.fillText(`${index + 1}/${total}`, M, top + 40); c.textAlign = "right"; c.direction = "rtl"; }

  // Words: the biggest size at which everything fits
  const cta = index === total - 1 ? design.cta.trim() : "", foot = cta ? 150 : nameShown ? 20 : 80;
  const areaTop = split ? cut + 48 : top + 170, areaBottom = bottom - foot, width = W - 2 * M, big = slide.big.trim();
  let size = 116, lineSize = 0, title: string[] = [], lines: string[][] = [], height = 0, bigSize = 0;
  const numbered = slide.lines.length > 1;
  for (; size >= 40; size -= 4) {
    lineSize = Math.max(30, Math.min(48, size * 0.55));
    c.font = font(800, size); title = wrap(c, slide.title, width);
    const wide = title.some((l) => c.measureText(l).width > width);
    c.font = font(500, lineSize); lines = slide.lines.map((l) => wrap(c, l, width - (numbered ? 80 : 0)));
    bigSize = 0;
    if (big) { bigSize = split ? size * 1.7 : size * 2.7; c.font = font(900, bigSize); bigSize = Math.min(bigSize, (bigSize * width) / c.measureText(big).width); }
    height = bigSize * 1.15 + title.length * size * 1.36 + (lines.length ? 34 : 0) + lines.reduce((n, l) => n + l.length * lineSize * 1.55 + (numbered ? 26 : 0), 0);
    if (!wide && height <= areaBottom - areaTop && title.length <= 4) break;
  }
  let y = onPhoto || split || index === 0 ? Math.max(areaTop, areaBottom - height) : areaTop + Math.max(0, (areaBottom - areaTop - height) / 2);
  if (split) y = areaTop + Math.max(0, (areaBottom - areaTop - height) / 2);
  if (big) { c.font = font(900, bigSize); c.fillStyle = accent; y += bigSize; c.fillText(big, W - M, y); y += bigSize * 0.15; }
  c.font = font(800, size); c.fillStyle = ink;
  for (const l of title) { y += size * 1.36; c.fillText(l, W - M, y - size * 0.34); }
  if (lines.length) y += 34;
  lines.forEach((l, i) => {
    if (numbered) {
      const r = 27, cy = y + lineSize * 0.78;
      c.fillStyle = accent; c.beginPath(); c.arc(W - M - r, cy, r, 0, Math.PI * 2); c.fill();
      c.fillStyle = textOn(accent); c.font = font(800, 30); c.textAlign = "center"; c.fillText(String(i + 1), W - M - r, cy + 11); c.textAlign = "right";
    }
    c.fillStyle = ink; c.font = font(500, lineSize);
    for (const row of l) { y += lineSize * 1.55; c.fillText(row, W - M - (numbered ? 80 : 0), y - lineSize * 0.42); }
    if (numbered) y += 26;
  });
  if (cta) {
    c.font = font(800, 40); const w = Math.min(width, c.measureText(cta).width + 88);
    c.fillStyle = accent; c.beginPath(); c.roundRect(W - M - w, bottom - 92, w, 92, 46); c.fill();
    c.fillStyle = textOn(accent); c.textAlign = "center"; c.fillText(cta, W - M - w / 2, bottom - 32, w - 40); c.textAlign = "right";
  }
}
