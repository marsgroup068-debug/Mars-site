import { TEMPLATE_KEYS } from "./templates";
import { z } from "zod";

/** Everything the plan is built on. "ask" is how the question sounds to the client. */
export const BRIEF_FIELDS = [
  { key: "business_name", group: "النشاط", required: true, label: "اسم النشاط", ask: "اسم نشاطك إيه؟" },
  { key: "industry", group: "النشاط", required: true, label: "المجال", ask: "النشاط في مجال إيه بالظبط؟" },
  { key: "heritage", group: "النشاط", required: false, label: "الحكاية والأصول", ask: "بدأتوا إمتى؟ وعندكم إيه مش عند غيركم: مصنع، ورشة، فريق متخصص، شهادات؟" },
  { key: "location", group: "النشاط", required: true, label: "الفروع ومناطق الخدمة", ask: "عندكم كام فرع وفين؟ وبتوصلوا لأنهي مناطق؟" },

  { key: "offer", group: "المنتجات والأسعار", required: true, label: "المنتجات أو الخدمات", ask: "بتبيعوا إيه؟ اكتبلي الأقسام الأساسية." },
  { key: "best_seller", group: "المنتجات والأسعار", required: true, label: "الأكتر مبيعا والأعلى ربح", ask: "إيه أكتر حاجة بتتباع؟ وإيه أكتر حاجة مكسبها كويس وعايز تزودها؟" },
  { key: "prices", group: "المنتجات والأسعار", required: true, label: "الأسعار", ask: "أسعاركم من كام لكام؟ ولو فيه عروض ثابتة قولي عليها." },
  { key: "order_value", group: "المنتجات والأسعار", required: true, label: "متوسط قيمة الطلب", ask: "العميل الواحد بيدفع في المتوسط كام في المرة؟ رقم تقريبي يكفي." },
  { key: "guarantee", group: "المنتجات والأسعار", required: false, label: "الضمان والخدمات المميزة", ask: "عندكم ضمان، استبدال، تفصيل، تجربة قبل الشراء، أو أي خدمة زيادة؟" },

  { key: "audience", group: "العميل", required: true, label: "العميل المثالي", ask: "مين أكتر ناس بتشتري منكم؟ السن، الشغل، المنطقة. ولو فيه أكتر من نوع قولهم كلهم." },
  { key: "occasions", group: "العميل", required: true, label: "بيشتري إمتى وليه", ask: "بيشتروا في أنهي مناسبات أو مواسم؟ وإيه أحسن وأضعف شهور عندك؟" },
  { key: "pains", group: "العميل", required: true, label: "التردد والشكاوى", ask: "إيه اللي بيخلي العميل يتردد؟ وإيه أكتر شكوى أو سؤال بيتكرر؟" },
  { key: "differentiator", group: "العميل", required: true, label: "ليه العميل يختاركم", ask: "ليه حد يختاركم إنتوا؟ إيه الحاجة اللي عملاءكم بيشكروا فيها؟" },

  { key: "sales_channels", group: "المبيعات دلوقتي", required: true, label: "بتبيعوا منين", ask: "الطلبات بتيجي منين: الفرع، موقع، واتساب، رسايل الصفحات؟ ومين أكتر واحد فيهم؟" },
  { key: "current_sales", group: "المبيعات دلوقتي", required: true, label: "الطلبات والمبيعات في الشهر", ask: "بتعملوا كام طلب في الشهر تقريبا، ومبيعات بكام؟ الرقم ده اللي هنحسب عليه الأهداف." },
  { key: "branch_visits", group: "المبيعات دلوقتي", required: false, label: "زوار الفرع", ask: "لو عندكم فرع: بيدخله كام واحد في اليوم، وكام من كل 10 بيشتروا؟" },
  { key: "payment_delivery", group: "المبيعات دلوقتي", required: false, label: "الدفع والشحن", ask: "بتقبلوا دفع بإيه؟ والشحن بياخد كام يوم وبكام؟" },
  { key: "response", group: "المبيعات دلوقتي", required: false, label: "الرد على العملاء", ask: "مين بيرد على الرسايل؟ وبيرد بعد قد إيه؟" },

  { key: "competitors", group: "المنافسين", required: true, label: "المنافسين ولينكاتهم", ask: "قولي 3 لـ 5 منافسين بالاسم، ومع كل واحد لينك صفحته أو موقعه." },
  { key: "competitor_view", group: "المنافسين", required: false, label: "هم أحسن في إيه وإنت أحسن في إيه", ask: "لو عميل محتار بينك وبينهم: هم أحسن منك في إيه، وإنت أحسن منهم في إيه؟" },

  { key: "links", group: "التسويق", required: true, label: "صفحاتكم وموقعكم وعدد المتابعين", ask: "ابعتلي لينكات صفحاتكم والموقع لو موجود، وعدد المتابعين في كل صفحة. لو مفيش صفحات قول مفيش." },
  { key: "current_marketing", group: "التسويق", required: true, label: "اللي اتعمل قبل كده ونتيجته", ask: "جربتوا إعلانات أو محتوى قبل كده؟ صرفتوا كام، وإيه اللي جاب نتيجة وإيه اللي ما نفعش؟" },
  { key: "influencers", group: "التسويق", required: false, label: "المؤثرين", ask: "اشتغلتوا مع مؤثرين؟ وعندكم استعداد تبعتوا منتجات أو تدفعوا؟" },
  { key: "tone", group: "التسويق", required: false, label: "الهوية وأسلوب الكلام", ask: "عندكم سلوجان؟ وتحبوا كلامكم يبقى عامل إزاي: رسمي، ودود، خفيف الدم؟" },
  { key: "filming", group: "التسويق", required: false, label: "المتاح للتصوير", ask: "إيه المتاح للتصوير: المكان، المنتجات، حد يطلع قدام الكاميرا؟ وعندكم صور أو فيديوهات جاهزة؟" },

  { key: "goal", group: "الهدف والميزانية", required: true, label: "الهدف بالأرقام", ask: "لو الـ 90 يوم الجايين نجحوا، إيه اللي هيكون اتغير؟ قولي رقم لو تقدر." },
  { key: "ad_budget", group: "الهدف والميزانية", required: true, label: "ميزانية الإعلانات الشهرية", ask: "تقدر تصرف كام في الشهر على الإعلانات نفسها؟ الرقم ده بره اشتراك مارس." },
  { key: "capacity", group: "الهدف والميزانية", required: false, label: "أقصى طاقة تنفيذ", ask: "لو الطلبات زادت فجأة، تقدروا تنفذوا لحد كام طلب في الشهر؟" },
  { key: "timing", group: "الهدف والميزانية", required: false, label: "مواعيد مهمة", ask: "فيه حاجة جاية قريب: فرع جديد، منتج جديد، عرض، موسم بتجهزوا له؟" },
  { key: "notes", group: "الهدف والميزانية", required: false, label: "ملاحظات وممنوعات", ask: "فيه أي حاجة ممنوعة أو لازم ناخد بالنا منها؟" },
] as const;
export type BriefKey = (typeof BRIEF_FIELDS)[number]["key"];
export type Brief = Partial<Record<BriefKey, string>>;
export const BRIEF_GROUPS = [...new Set(BRIEF_FIELDS.map((f) => f.group))].map((name) => ({ name, fields: BRIEF_FIELDS.filter((f) => f.group === name) }));

const text = z.string();
const note = text.nullable();
const list = z.array(text);
const whole = z.number().int();

export const InterviewTurn = z.object({
  reply: text.describe("الرسالة اللي العميل هيقراها"),
  brief: z.array(z.object({ key: z.enum(BRIEF_FIELDS.map((f) => f.key) as [BriefKey, ...BriefKey[]]), value: text }))
    .describe("بس الخانات اللي اتعرفت أو اتغيرت من آخر رسالة. القيمة كاملة، مش الزيادة بس"),
  level: z.enum(["1", "2", "3"]).nullable().describe("مستوى النشاط لو بقى واضح من كلامه، وإلا null"),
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

const Shoots = z.array(z.object({ month: whole.describe("1 أو 2 أو 3"), sessions: whole, reason: text })).describe("جلسات التصوير اللي الخطة محتاجاها، صف لكل شهر");
const headline = text.describe("عنوان الصفحة: جملة قصيرة بتقول النتيجة، مش اسم القسم");

/* The plan follows Mars's own deck: where are we, where are we going, how do we get there.
   It is written in three parts, each one built on the parts before it. */

export const Analysis = z.object({
  headline: headline.describe("تشخيص الوضع كله في جملة قصيرة"),
  summary: text.describe("3 جمل بالكتير"),
  stats: z.array(z.object({ value: text.describe("رقم أو كلمتين"), label: text })).describe("4 حقائق عن البراند من بياناته"),
  decision: z.object({ avoid: text.describe("مش هننافس على إيه"), own: text.describe("هنمتلك إيه") }),
  market: z.object({ headline, numbers: z.array(z.object({ value: text, label: text, source: text.describe("اسم المصدر وسنته") })).describe("3 أرقام بمصدر، أو فاضية"),
    truths: z.array(z.object({ fact: text, meaning: text.describe("معناها للبراند") })).describe("من 4 لـ 6") }),
  seasons: z.object({ headline, rows: z.array(z.object({ date: text, occasion: text, opportunity: text })) }),
  diagnosis: z.object({ headline, have: list.describe("الموجود، من 4 لـ 6"), missing: list.describe("الناقص، من 4 لـ 6") }),
  competitors: z.object({ headline, rows: z.array(z.object({ name: text, followers: text, heritage: text, branches: text, website: text, prices: text, service: text, engagement: text }))
    .describe("أول صف هو البراند نفسه وبعده 3 لـ 4 منافسين"), note: text.describe("مصدر البيانات وتاريخها، واللي لسه محتاج استكمال") }),
  map: z.object({ headline, x_low: text, x_high: text, y_low: text, y_high: text,
    points: z.array(z.object({ name: text, kind: z.enum(["now", "target", "rival"]), x: whole, y: whole, note: text })).describe("البراند now وtarget، وكل منافس rival. x وy من 0 لـ 100"),
    white_space: text.describe("المساحة الفاضية اللي هنتحرك لها") }),
  rivals: z.object({ headline, cards: z.array(z.object({ name: text, strengths: list, gaps: list, answer: text.describe("ردنا عليه") })).describe("كارت لكل منافس") }),
  gaps: z.object({ headline, rows: z.array(z.object({ gap: text, use: text.describe("هنستغلها إزاي") })).describe("7 ثغرات في السوق") }),
  errc: z.object({ headline, eliminate: list, reduce: list, raise: list, create: list }),
  swot: z.object({ headline, strengths: list, weaknesses: list, opportunities: list, threats: list }),
  tows: z.object({ headline, so: text.describe("قوة × فرصة: الخطوة"), wo: text.describe("ضعف × فرصة"), st: text.describe("قوة × تهديد"), wt: text.describe("ضعف × تهديد") }),
  science: z.object({ headline, rows: z.array(z.object({ framework: text, use: text.describe("استخدمناه فين في الخطة دي") })) }),
  sources: z.array(z.object({ title: text, url: text })).describe("المصادر اللي اتاخد منها كلام فعلا"),
});
export type Analysis = z.infer<typeof Analysis>;

export const Direction = z.object({
  positioning: z.object({ headline, word: text.describe("كلمة واحدة أو اتنين البراند يمتلكها"), statement: text.describe("لمين، بنقدم إيه، عشان إيه"), promise: text, proofs: list.describe("أسباب التصديق"), tone: text }),
  personas: z.object({ headline, cards: z.array(z.object({ name: text, age: text, job: text.describe("الشغل والمنطقة"), goal: text.describe("المهمة اللي بيشتري عشانها"), pain: text, channel: text, message: text })).describe("3 شخصيات") }),
  idea: z.object({ slogan: text, line: text.describe("سطر يشرح الفكرة"), chapters: z.array(z.object({ title: text, text })).describe("3 فصول، واحد لكل مرحلة من 1 لـ 3") }),
  phases: z.array(z.object({ name: text, from_week: whole, to_week: whole, focus: text })).describe("4 مراحل: التجهيز (أسبوع 0) وبعدها 3 مراحل بتغطي الأسابيع من 1 لـ 13 من غير فراغ"),
  goals: z.object({ headline, rows: z.array(z.object({ goal: text, metric: text, target: text })).describe("مؤشرات الوعي والتفاعل والخدمة. المبيعات والطلبات والزيارات بتتضاف لوحدها من sales") }),
  sales: z.object({ headline, scenarios: z.array(z.object({ name: text, orders: whole.describe("طلبات الأونلاين في الـ 90 يوم"), order_value: whole, visits: whole.describe("زيارات الفرع من التسويق في الـ 90 يوم، 0 لو مفيش فرع"), visit_rate: whole.describe("كام في المية من الزوار بيشتري"), visit_value: whole, basis: text.describe("بنينا الأرقام على إيه") }))
    .describe("3 بالترتيب: متحفظ، متوقع، متفائل"),
    months: z.array(z.object({ month: whole, online: whole, branches: whole })).describe("نصيب كل شهر بالمية من مبيعات الأونلاين ومن مبيعات الفروع. كل عمود مجموعه 100") }),
  investment: z.object({ headline, ads: z.array(z.object({ month: whole, amount: whole })).describe("ميزانية الإعلانات لكل شهر من الـ 3"), one_time: z.array(z.object({ item: text, cost: whole })).describe("تكاليف مرة واحدة العميل ذكر سعرها، أو فاضية"), included: list, excluded: list }),
  assumptions: list.describe("أي حاجة افترضناها ومحتاجة تأكيد من العميل"),
});
export type Direction = z.infer<typeof Direction>;

export const Execution = z.object({
  website: z.object({ headline, groups: z.array(z.object({ title: text, items: list })).describe("3 مجموعات: التسوق، ميزة الكلمة اللي بنمتلكها، الثقة"), rows: z.array(z.object({ topic: text, detail: text })).describe("المنصة والدومين، الدفع والشحن، التتبع") }),
  content: z.object({ headline, mix: z.array(z.object({ format: z.enum(["ريل", "تصميم", "كاروسيل", "ستوري"]), count: whole })).describe("في الشهر، والمجموع هو عدد قطع الباقة"), rule: text.describe("قاعدة الإنتاج") }),
  pillars: z.array(z.object({ name: text, percent: whole, purpose: text, examples: text })).describe("من 4 لـ 5 محاور، مجموع نسبها 100"),
  channels: z.array(z.object({ platform: z.enum(PLATFORMS), role: text })),
  reels: z.array(z.object({ title: text, hook: text, idea: text })).describe("6 أفكار ريلز جاهزة"),
  weeks: z.array(z.object({ week: whole, content: text.describe("المحتوى والأنشطة"), ads: text })).describe("14 صف: أسبوع 0 للتجهيز ومن 1 لـ 13"),
  ads: z.object({ headline, split: z.array(z.object({ platform: text, percent: whole })).describe("مجموعها 100"),
    stages: z.array(z.object({ stage: z.enum(["See", "Think", "Do"]), audience: text, creative: text })),
    funnel: z.array(z.object({ month: whole, see: whole, think: whole, do: whole })).describe("كل شهر مجموعه 100") }),
  influencers: z.object({ headline, rows: z.array(z.object({ type: text, task: text, offer: text })) }),
  branches: list.describe("اللي هيتعمل جوه الفروع، فاضية لو مفيش فرع"),
  whatsapp: z.array(z.object({ day: whole, message: text })).describe("بعد الشراء: يوم 0 و3 و10 و30 و45"),
  measurement: list, risks: z.array(z.object({ risk: text, answer: text })),
  next_steps: list.describe("المطلوب من العميل عشان نبدأ"),
  shoots: Shoots,
});
export type Execution = z.infer<typeof Execution>;

export const Plan = Analysis.extend(Direction.shape).extend(Execution.shape).extend({
  start: text, currency: text, demo: z.boolean(), level: whole.optional(),
  fee: z.number().nullable().describe("اشتراك مارس عن الـ 90 يوم"),
});
export type Plan = z.infer<typeof Plan>;

/** The short plan the site wrote before it followed the deck. Kept so those clients can still open theirs. */
const Month = z.object({ theme: text, focus: text, campaign: text });
export const ShortPlan = z.object({
  summary: text, positioning: text, tone: text,
  objectives: z.array(z.object({ goal: text, metric: text })),
  audiences: z.array(z.object({ segment: text, need: text, message: text })),
  pillars: z.array(z.object({ name: text, purpose: text, examples: text })),
  channels: z.array(z.object({ platform: z.enum(PLATFORMS), role: text })),
  month_1: Month, month_2: Month, month_3: Month,
  shoots: Shoots, ads: text, assumptions: list,
});
export type ShortPlan = z.infer<typeof ShortPlan>;
export type Strategy = Plan | ShortPlan;
export const isPlan = (s: Strategy): s is Plan => "decision" in s;

/** The words and choices of a design. The site draws the picture, so every line has to fit on it. */
export const Design = z.object({
  // Designs written before the library have none, and are drawn in the classic look
  template: z.enum(TEMPLATE_KEYS).optional(),
  style: z.enum(["color", "light", "dark"]).describe("color خلفية بلون البراند، light خلفية فاتحة، dark خلفية غامقة"),
  photo: text.nullable().describe("كود صورة من client_photos زي p1، أو null لو مفيش صورة مناسبة"),
  slides: z.array(z.object({
    big: text.describe("رقم أو كلمة واحدة تتكتب كبيرة جدا، أو فاضي"),
    title: text.describe("لحد 8 كلمات"),
    lines: list.describe("لحد 4 سطور، كل سطر لحد 9 كلمات. فاضية لو العنوان كفاية"),
  })).describe("شريحة واحدة للتصميم وغلاف الريل، ومن 3 لـ 7 للكاروسيل"),
  cta: text.describe("الخطوة المطلوبة في 2 لـ 4 كلمات، أو فاضي"),
});
export type Design = z.infer<typeof Design>;

/** The four audience circles Google's marketing team made known, widest first. */
export const STAGES = ["See", "Think", "Do", "Care"] as const;
export type Stage = (typeof STAGES)[number];
export const Reel = z.object({
  stage: z.enum(STAGES).describe("الدايرة اللي الريل بيكلمها"),
  why: text.describe("سطر واحد: ليه الناس دي هتقف وتكمل"),
  hook_show: text.describe("اللي بنشوفه في أول 3 ثواني"),
  hooks: list.describe("هوكين بديلين لنفس الريل، كل واحد من نوع مختلف عن الأساسي"),
  scenes: z.array(z.object({
    seconds: whole.describe("مدة المشهد"),
    say: text.describe("الكلام اللي بيتقال بالحرف، أو فاضي لو المشهد من غير كلام"),
    show: text.describe("اللقطة والحركة"),
    screen: text.describe("المكتوب على الشاشة لحد 6 كلمات، أو فاضي"),
  })).describe("من 3 لـ 6 مشاهد بعد الهوك وقبل الـ CTA"),
  cta: text.describe("الجملة الأخيرة بالحرف، فيها طلب واحد"),
  cta_show: text.describe("اللي بنشوفه مع الـ CTA"),
});
export type Reel = z.infer<typeof Reel>;
export const isFilm = (format: string) => format === "ريل" || format === "ستوري";
/** How long a reel runs, with 3 seconds each for the hook and the call to action. */
export const lengthOf = (r: Reel) => 6 + r.scenes.reduce((n, s) => n + Math.max(0, s.seconds), 0);

export const ContentFields = z.object({
  platform: z.enum(PLATFORMS),
  format: z.enum(FORMATS),
  pillar: text, title: text,
  hook: text.describe("للريل: أول جملة تتقال بالحرف. لغيره: الجملة اللي بتشد"),
  script: text.describe("فاضي دايما. سكريبت الريل مكانه reel، ونص التصميم مكانه design"),
  caption: text,
  hashtags: z.array(text),
  design_brief: text.describe("توجيه واضح للمونتير. فاضي للتصميم والكاروسيل"),
  needs_shoot: z.boolean(),
  shot_list: z.array(text).describe("اللقطات المطلوبة للريل، وفاضية للتصميم"),
  design: Design.nullable(),
  reel: Reel.nullable().describe("السكريبت الكامل للريل. null لغير الريل"),
});
export type ContentFields = z.infer<typeof ContentFields>;
/** What the writer returns: a piece always comes with its design, or the cover for a reel. */
export const ContentDraft = ContentFields.extend({ design: Design.extend({ template: z.enum(TEMPLATE_KEYS).describe("القالب الأنسب للكلام ده من قايمة القوالب") }) });
export type ContentDraft = z.infer<typeof ContentDraft>;
export const ContentBatch = z.object({ items: z.array(ContentDraft) });
export type ContentBatch = z.infer<typeof ContentBatch>;
