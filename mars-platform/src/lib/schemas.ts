import { z } from "zod";

export const BRIEF_FIELDS = [
  { key: "business_name", label: "اسم النشاط", required: true },
  { key: "industry", label: "المجال", required: true },
  { key: "offer", label: "المنتجات أو الخدمات", required: true },
  { key: "prices", label: "متوسط الأسعار", required: false },
  { key: "location", label: "المكان ومناطق الخدمة", required: true },
  { key: "audience", label: "العميل المثالي", required: true },
  { key: "goal", label: "الهدف من التسويق", required: true },
  { key: "differentiator", label: "ليه العميل يختاركم", required: true },
  { key: "competitors", label: "المنافسين", required: false },
  { key: "current_marketing", label: "التسويق الحالي ونتيجته", required: false },
  { key: "tone", label: "أسلوب الكلام والهوية", required: false },
  { key: "filming", label: "المتاح للتصوير", required: false },
  { key: "ad_budget", label: "ميزانية الإعلانات الشهرية", required: false },
  { key: "notes", label: "ملاحظات وممنوعات", required: false },
] as const;
export type BriefKey = (typeof BRIEF_FIELDS)[number]["key"];
export type Brief = Partial<Record<BriefKey, string>>;

const text = z.string();
const note = text.nullable();

export const InterviewTurn = z.object({
  reply: text.describe("الرسالة اللي العميل هيقراها"),
  brief: z.object({
    business_name: note, industry: note, offer: note, prices: note, location: note, audience: note, goal: note,
    differentiator: note, competitors: note, current_marketing: note, tone: note, filming: note, ad_budget: note, notes: note,
  }).describe("بس الخانات اللي اتعرفت أو اتغيرت من آخر رسالة، والباقي null"),
});
export type InterviewTurn = z.infer<typeof InterviewTurn>;

/** One reply from the account manager who stays with the client after the interview. */
export const SupportTurn = z.object({
  reply: text.describe("الرسالة اللي العميل هيقراها"),
  action: z.enum(["none", "change_plan", "change_item", "team"]),
  item_number: z.number().int().nullable().describe("رقم القطعة مع change_item بس"),
  note: note.describe("المطلوب بالتفصيل مع أي action غير none"),
});
export type SupportTurn = z.infer<typeof SupportTurn>;

export const PLATFORMS = ["Instagram", "Facebook", "TikTok", "YouTube", "LinkedIn", "Snapchat", "X"] as const;
export const FORMATS = ["ريل", "تصميم", "كاروسيل", "ستوري"] as const;

const Month = z.object({ theme: text, focus: text, campaign: text });
export const Strategy = z.object({
  summary: text.describe("ملخص الخطة في 3 جمل"),
  positioning: text,
  tone: text,
  objectives: z.array(z.object({ goal: text, metric: text.describe("إزاي هنقيسه") })),
  audiences: z.array(z.object({ segment: text, need: text, message: text })),
  pillars: z.array(z.object({ name: text, purpose: text, examples: text })),
  channels: z.array(z.object({ platform: z.enum(PLATFORMS), role: text })),
  month_1: Month, month_2: Month, month_3: Month,
  shoots: z.array(z.object({ month: z.number().int().describe("1 أو 2 أو 3"), sessions: z.number().int(), reason: text }))
    .describe("جلسات التصوير اللي الخطة محتاجاها، صف لكل شهر"),
  ads: text.describe("مقترح الإعلانات الممولة، لمراجعة الميديا باير"),
  assumptions: z.array(text).describe("أي معلومة ناقصة افترضناها ومحتاجة تأكيد"),
});
export type Strategy = z.infer<typeof Strategy>;

export const ContentFields = z.object({
  platform: z.enum(PLATFORMS),
  format: z.enum(FORMATS),
  pillar: text, title: text,
  hook: text.describe("أول جملة أو أول 3 ثواني"),
  script: text.describe("السكريبت كامل للريل، أو النص المكتوب على كل سلايد للتصميم"),
  caption: text,
  hashtags: z.array(text),
  design_brief: text.describe("توجيه واضح للمصمم أو المونتير"),
  needs_shoot: z.boolean(),
  shot_list: z.array(text).describe("اللقطات المطلوبة، فاضية لو مفيش تصوير"),
});
export type ContentFields = z.infer<typeof ContentFields>;
export const ContentMonth = z.object({
  items: z.array(ContentFields.extend({ day: z.number().int().describe("من 1 لـ 30") })),
});
export type ContentMonth = z.infer<typeof ContentMonth>;
