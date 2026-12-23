import { BRIEF_FIELDS, type BriefKey, type ContentFields } from "../schemas";
import type { Provider } from "./index";

/* Fixed answers for trying the whole journey without an API key. Nothing here is AI output. */

const QUESTIONS: Record<BriefKey, string> = {
  business_name: "اسم نشاطك إيه؟",
  industry: "أهلا بيك. النشاط ده في مجال إيه؟",
  offer: "حلو. بتقدموا إيه بالظبط، وإيه أكتر حاجة بتتباع؟",
  prices: "متوسط الأسعار عندكم في حدود كام؟",
  location: "موجودين فين، وبتخدموا أنهي مناطق؟",
  audience: "مين أكتر عميل بيشتري منكم؟ سنه، وبيدور على إيه؟",
  goal: "لو الـ 3 شهور الجايين نجحوا، إيه اللي هيكون اتغير عندك؟",
  differentiator: "ليه حد يختاركم إنتوا مش المنافس؟",
  competitors: "مين أقرب منافسين ليكم؟",
  current_marketing: "بتعملوا تسويق دلوقتي؟ وإيه اللي نفع وإيه اللي ما نفعش؟",
  tone: "تحب أسلوب كلامكم يبقى عامل إزاي؟",
  filming: "إيه المتاح للتصوير: المكان، المنتجات، حد من الفريق يطلع قدام الكاميرا؟",
  ad_budget: "حاطط ميزانية شهرية للإعلانات في حدود كام؟",
  notes: "فيه أي حاجة ممنوعة أو لازم ناخد بالنا منها؟",
};

export const demo: Provider = {
  async interview(_system, history, brief) {
    const missing = BRIEF_FIELDS.filter((f) => !brief[f.key]);
    const update = Object.fromEntries(BRIEF_FIELDS.map((f) => [f.key, null])) as Record<BriefKey, string | null>;
    if (missing[0]) update[missing[0].key] = history.at(-1)!.content;
    const next = missing[1];
    return { value: { brief: update, reply: next ? QUESTIONS[next.key] : "كده الصورة كملت. راجع الملف، ولو كله تمام اضغط \"اعتمد الملف\"." } };
  },

  async support(_system, history) {
    const said = history.at(-1)!.content;
    if (/عدل|غير|تعديل/.test(said)) return { value: { reply: "تمام، بعت التعديل ده يتنفذ في الخطة.", action: "change_plan", item_number: null, note: said } };
    if (/كلم|حد من|اتصل/.test(said)) return { value: { reply: "وصلت طلبك لفريق مارس.", action: "team", item_number: null, note: said } };
    return { value: { reply: "ده رد تجريبي ثابت. مع الذكاء الاصطناعي الحقيقي هرد على سؤالك من خطتك ومحتواك.", action: "none", item_number: null, note: null } };
  },

  async strategy(_prompt, project) {
    const b = project.brief;
    const name = b.business_name ?? "النشاط";
    return { value: {
      summary: `خطة 3 شهور لـ ${name}. نبدأ بالتعريف وبناء الثقة، وبعدها نحول المهتمين لعملاء. (نص تجريبي)`,
      positioning: `${name}: ${b.differentiator ?? ""}`,
      tone: b.tone || "ودود ومباشر",
      objectives: [
        { goal: b.goal ?? "زيادة العملاء", metric: "عدد الرسايل والحجوزات كل أسبوع" },
        { goal: "تعريف ناس جديدة بالنشاط", metric: "الوصول لغير المتابعين" },
      ],
      audiences: [{ segment: b.audience ?? "الجمهور الأساسي", need: "يطمن قبل ما يشتري", message: b.differentiator ?? "" }],
      pillars: [
        { name: "من جوه المكان", purpose: "نبني ثقة", examples: "كواليس الشغل، يوم مع الفريق" },
        { name: "أسئلة العملاء", purpose: "نشيل التردد", examples: "إجابات قصيرة على أكتر الأسئلة" },
        { name: "المنتج في الاستخدام", purpose: "نحول الاهتمام لشراء", examples: "تجربة كاملة من الأول للآخر" },
      ],
      channels: [{ platform: "Instagram", role: "القناة الأساسية للريلز والتصميمات" }, { platform: "TikTok", role: "الوصول لناس جديدة" }],
      month_1: { theme: "اتعرف علينا", focus: "الحكاية والمكان والناس", campaign: "سلسلة ريلز تعريفية" },
      month_2: { theme: "ليه إحنا", focus: "الثقة والإجابة على الاعتراضات", campaign: "أسئلة وأجوبة كل أسبوع" },
      month_3: { theme: "جرب بنفسك", focus: "تحويل المهتمين لعملاء", campaign: "دعوة للتجربة" },
      shoots: [1, 2, 3].map((month) => ({ month, sessions: Math.min(1, project.shoots_per_month), reason: "تصوير ريلز الشهر في زيارة واحدة" })),
      ads: "تمويل أفضل ريلز بعد أول أسبوعين، على نطاق محلي. القرار والميزانية للميديا باير.",
      assumptions: b.ad_budget ? [] : ["ميزانية الإعلانات لسه متحددتش."],
    } };
  },

  async content(_prompt, project, strategy, sessions) {
    const name = project.brief.business_name ?? "المكان";
    return { value: { items: Array.from({ length: project.posts_per_month }, (_, i) => {
      const filmed = sessions > 0 && i % 3 === 0;
      const pillar = strategy.pillars[i % strategy.pillars.length]!;
      return {
        day: Math.min(30, 1 + Math.floor((i * 30) / project.posts_per_month)),
        platform: i % 4 === 3 ? "TikTok" as const : "Instagram" as const,
        format: filmed ? "ريل" as const : i % 3 === 1 ? "كاروسيل" as const : "تصميم" as const,
        pillar: pillar.name,
        title: `${pillar.name}: فكرة ${i + 1}`,
        hook: "أول سؤال بنسمعه كل يوم...",
        script: filmed
          ? `مشهد 1: لقطة قريبة من جوه ${name}.\nالصوت: "أول سؤال بنسمعه كل يوم هو..."\n\nمشهد 2: حد من الفريق بيجاوب للكاميرا.\n\nمشهد 3: النتيجة، والعنوان على الشاشة.`
          : "سلايد 1: السؤال.\nسلايد 2: الإجابة في سطر.\nسلايد 3: كلمنا نساعدك.",
        caption: `عندك نفس السؤال؟ اكتبه في التعليقات وفريق ${name} هيرد عليك.`,
        hashtags: ["#تجربة", "#مصر", "#القاهرة", "#محتوى_تجريبي"],
        design_brief: filmed ? "قطع سريع، ترجمة على الشاشة، موسيقى هادية." : "استخدم قالب الأسئلة، والنص في النص بخط كبير.",
        needs_shoot: filmed,
        shot_list: filmed ? ["لقطة واسعة للمكان", "لقطة قريبة للتفاصيل", "حد من الفريق بيتكلم للكاميرا"] : [],
      };
    }) } };
  },

  async rewrite(_prompt, item, instructions) {
    const { platform, format, pillar, title, hook, script, caption, hashtags, design_brief, needs_shoot, shot_list } = item;
    const value: ContentFields = { platform, format, pillar, title, hook, script, hashtags, design_brief, needs_shoot, shot_list,
      caption: `${caption}\n\n(تعديل تجريبي: ${instructions})` };
    return { value };
  },
};
