import type { Design } from "./schemas";

/** The ready-made looks. `use` is read by the AI when it picks one, and by people in the library. */
export const TEMPLATES = {
  classic: { name: "كلاسيك", use: "عنوان واضح على خلفية هادية. ينفع لأي حاجة" },
  magazine: { name: "مجلة", use: "قصة أو منتج بشكل صفحة مجلة. أقوى مع صورة" },
  poster: { name: "بوستر", use: "جملة قصيرة قوية بخط ضخم يوقف السكرول" },
  arch: { name: "قوس", use: "أناقة وهدوء: تجميل، أزياء، ضيافة، ديكور. أقوى مع صورة أو رقم" },
  frame: { name: "إطار", use: "مناسبة أو تهنئة أو إعلان راقي في نص الصفحة" },
  quote: { name: "اقتباس", use: "رأي أو جملة تتقال، من غير نقط كتير" },
  number: { name: "رقم", use: "رقم أو نسبة أو مدة هي البطل. لازم big" },
  cards: { name: "كروت", use: "خطوات أو نصايح أو مميزات: من 2 لـ 4 سطور" },
  split: { name: "نصين", use: "صورة جنب الكلام، للمنتج والخدمة والفريق" },
  blocks: { name: "بلوكات", use: "شكل هندسي جريء وشبابي، للبراند والتوعية" },
  gradient: { name: "تدرج", use: "إحساس عصري: تقنية، تعليم، صحة، خدمات" },
  ticket: { name: "تذكرة عرض", use: "عرض أو خصم حقيقي العميل قال عليه. big هو قيمة العرض" },
  chat: { name: "محادثة", use: "سؤال من عميل والرد عليه: العنوان سؤال، والسطور ردود قصيرة" },
} as const;
export type TemplateKey = keyof typeof TEMPLATES;
export const TEMPLATE_KEYS = Object.keys(TEMPLATES) as [TemplateKey, ...TemplateKey[]];

/** An offer, a quote and a chat say something by their shape, so they are only used when someone chose them. */
export const GENERAL = TEMPLATE_KEYS.filter((k) => k !== "ticket" && k !== "quote" && k !== "chat");

/** Whether the words of a design can fill this look. */
export function suits(key: TemplateKey, d: Pick<Design, "slides">): boolean {
  const first = d.slides[0], one = d.slides.length === 1;
  if (!first) return key === "classic";
  const words = first.title.split(/\s+/).filter(Boolean).length;
  switch (key) {
    case "number": return d.slides.some((s) => s.big);
    case "ticket": return one && Boolean(first.big) && first.lines.length <= 2;
    case "cards": return d.slides.some((s) => s.lines.length >= 2);
    case "chat": return one && first.lines.length >= 1 && first.lines.length <= 4;
    case "quote": return one && !first.big && first.lines.length <= 1 && words >= 3;
    default: return true;
  }
}
/** Keeps the writer's choice when the words fill it and it isn't a repeat of the last ones, or takes the next look that works. */
export function pickTemplate(wanted: TemplateKey | undefined, d: Pick<Design, "slides">, recent: TemplateKey[]): TemplateKey {
  if (wanted && suits(wanted, d) && !recent.slice(-2).includes(wanted)) return wanted;
  const last = (k: TemplateKey) => recent.lastIndexOf(k);
  return GENERAL.filter((k) => suits(k, d)).sort((a, b) => last(a) - last(b))[0] ?? "classic";
}
