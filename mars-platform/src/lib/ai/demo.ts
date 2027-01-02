import { showDay, addDays } from "../dates";
import { occasions } from "../plan";
import { GENERAL } from "../templates";
import { BRIEF_FIELDS, STAGES, type ContentDraft } from "../schemas";
import type { Provider } from "./index";

/* Fixed answers for trying the whole journey without an API key. Nothing here is AI output. */

const LATER = "تُستكمل";
/** First number in an answer like "10 آلاف جنيه". Only the sample text needs this. */
function num(value: string | undefined, otherwise: number): number {
  const m = value?.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/(\d)[,،](?=\d{3})/g, "$1").match(/(\d+)\s*(ألف|الف|آلاف|الاف|k)?/i);
  return m ? Number(m[1]) * (m[2] ? 1000 : 1) : otherwise;
}

export const demo: Provider = {
  async interview(_system, history, brief) {
    const missing = BRIEF_FIELDS.filter((f) => !brief[f.key]);
    return { value: { level: missing[1] ? null : "1", brief: missing[0] ? [{ key: missing[0].key, value: history.at(-1)!.content }] : [],
      reply: missing[1]?.ask ?? "كده الصورة كملت. راجع الملف، ولو كله تمام اضغط \"اعتمد الملف\"." } };
  },

  async support(_system, history) {
    const said = history.at(-1)!.content;
    if (/عدل|غير|تعديل/.test(said)) return { value: { reply: "تمام، بعت التعديل ده يتنفذ في الخطة.", action: "change_plan", item_number: null, note: said } };
    if (/كلم|حد من|اتصل/.test(said)) return { value: { reply: "وصلت طلبك لفريق مارس.", action: "team", item_number: null, note: said } };
    return { value: { reply: "ده رد تجريبي ثابت. مع الذكاء الاصطناعي الحقيقي هرد على سؤالك من خطتك ومحتواك.", action: "none", item_number: null, note: null } };
  },

  async research() { return { value: "" }; },

  async analysis(_prompt, { brief: b }, start) {
    const name = b.business_name ?? "البراند", rivals = ["المنافس الأول", "المنافس التاني", "المنافس التالت"];
    const seasons = occasions(start, 90).slice(0, 5);
    return { value: {
      headline: `${name} عنده اللي يستاهل، بس لسه محدش عارفه`,
      summary: "دي خطة تجريبية بشكل الخطة الكامل، والنصوص فيها ثابتة. الخطة الحقيقية هتتكتب من إجاباتك ومن بحث عن سوقك ومنافسينك.",
      stats: [{ value: b.order_value || LATER, label: "متوسط قيمة الطلب" }, { value: b.current_sales || LATER, label: "الطلبات والمبيعات في الشهر" }, { value: b.prices || LATER, label: "الأسعار" }, { value: b.ad_budget || LATER, label: "ميزانية الإعلانات في الشهر" }],
      decision: { avoid: "مش هننافس على السعر ولا على عدد المتابعين.", own: b.differentiator || "هنمتلك الثقة قبل الشراء." },
      market: { headline: "العميل بيسأل ويقارن قبل ما يشتري", numbers: [], truths: [
        { fact: "القرار بيبدأ من الموبايل", meaning: "أول 3 ثواني في الريل أهم من شكل الصفحة" }, { fact: "الناس بتسأل عن السعر الأول", meaning: "السعر يبقى واضح في كل قطعة" },
        { fact: "الثقة قبل الدفع", meaning: "تجارب حقيقية وضمان مكتوب" }, { fact: "الرد السريع بيقفل البيعة", meaning: "وقت الرد مؤشر بنتابعه كل أسبوع" }] },
      seasons: { headline: "المواسم بتقول نتكلم إمتى", rows: seasons.length ? seasons.map((o) => ({ date: showDay(o.date), occasion: o.name, opportunity: "حملة قبلها بأسبوعين" })) : [{ date: showDay(addDays(start, 30)), occasion: "نص المدة", opportunity: "عرض مرتبط بالأكتر مبيعا" }] },
      diagnosis: { headline: "الأساس موجود، واللي ناقص هو النظام", have: [b.best_seller || "منتج مطلوب", b.heritage || "خبرة في المجال", b.guarantee || "خدمة بعد البيع", "عملاء حاليين راضيين"],
        missing: ["خطة نشر ثابتة", "تتبع يقول كل طلب جه منين", "رد سريع ومكتوب على الأسئلة المتكررة", "محتوى بيبيع مش بيعرض بس"] },
      competitors: { headline: "المنافسين كتير، والفرق في التفاصيل", rows: [
        { name, followers: LATER, heritage: b.heritage || LATER, branches: b.location || LATER, website: LATER, prices: b.prices || LATER, service: b.guarantee || LATER, engagement: LATER },
        ...rivals.map((r) => ({ name: r, followers: LATER, heritage: LATER, branches: LATER, website: LATER, prices: LATER, service: LATER, engagement: LATER }))],
        note: "نموذج تجريبي. في الخطة الحقيقية الذكاء الاصطناعي بيدور على بيانات كل منافس، واللي ما يلاقيهوش بيفضل \"تُستكمل\" ومعاه زيارة عميل سري." },
      map: { headline: "المساحة الفاضية: خدمة شخصية بسعر واضح", x_low: "سعر أقل", x_high: "سعر أعلى", y_low: "خدمة عامة", y_high: "خدمة شخصية", points: [
        { name, kind: "now", x: 42, y: 38, note: "قريب من الكل" }, { name: `${name} بعد 90 يوم`, kind: "target", x: 52, y: 82, note: "لوحده في المساحة" },
        { name: rivals[0]!, kind: "rival", x: 78, y: 48, note: "أغلى ومعروف" }, { name: rivals[1]!, kind: "rival", x: 20, y: 22, note: "أرخص ومن غير خدمة" }, { name: rivals[2]!, kind: "rival", x: 64, y: 16, note: "منتشر ومن غير تميز" }],
        white_space: "محدش بيقدم اهتمام شخصي بسعر مفهوم." },
      rivals: { headline: "كل منافس ليه رد", cards: rivals.map((r, i) => ({ name: r, strengths: [["معروف أكتر", "سعره أقل", "منتشر في مناطق أكتر"][i]!, "بينشر بانتظام"], gaps: ["رده بطيء", ["سعره مش معلن", "مفيش ضمان واضح", "كلامه عام"][i]!], answer: ["سعر واضح من أول رسالة", "ضمان مكتوب وتجربة قبل الشراء", "كلام لشخص بعينه مش للكل"][i]! })) },
      gaps: { headline: "7 ثغرات يعني 7 فرص", rows: [["السعر مستخبي", "نكتب السعر في كل قطعة"], ["الرد متأخر", "رد في أقل من 15 دقيقة في مواعيد الشغل"], ["مفيش حد بيشرح", "سلسلة أسئلة وإجابات"], ["مفيش تجارب حقيقية", "عميل حقيقي كل أسبوع بموافقته"],
        ["مفيش متابعة بعد الشراء", "5 رسايل واتساب جاهزة"], ["الكلام رسمي زيادة", b.tone || "نتكلم زي ما الناس بتتكلم"], ["المواسم بتعدي", "كل موسم يتجهز قبله بأسبوعين"]].map(([gap, use]) => ({ gap: gap!, use: use! })) },
      errc: { headline: "هنشيل إيه ونزود إيه", eliminate: ["البوستات اللي من غير هدف"], reduce: ["التخفيضات العشوائية"], raise: ["سرعة الرد", "وضوح السعر"], create: ["متابعة بعد الشراء", "سلسلة باسم البراند"] },
      swot: { headline: "الصورة كاملة في 4 مربعات", strengths: [b.differentiator || "ميزة واضحة", b.best_seller || "منتج مطلوب"], weaknesses: ["وجود رقمي محدود", b.pains || "أسئلة متكررة من غير إجابة"], opportunities: ["منافسين ردهم بطيء", "مواسم جاية خلال الـ 90 يوم"], threats: ["منافس ينزل السعر", "تكلفة الإعلان تزيد في المواسم"] },
      tows: { headline: "من التحليل للخطوة", so: "نقول ميزتنا في وقت الموسم", wo: "رد سريع يكسب العميل اللي زهق من المنافس", st: "نبيع القيمة والضمان مش السعر", wt: "ميزانية بتتحرك كل أسبوع حسب النتيجة" },
      science: { headline: "كل قرار وراه أساس معروف", rows: [["STP و7Ps، فيليب كوتلر", "اختيار العميل قبل اختيار القناة"], ["Positioning، ريس وتراوت", "كلمة واحدة نمتلكها"], ["How Brands Grow، بايرون شارب", "نوصل لناس جديدة كل شهر"], ["Binet & Field", "نوازن بين الوعي والبيع"], ["Jobs to be Done", "الرسالة عن المهمة مش المنتج"], ["Influence، سيالديني", "تجارب وضمان قبل الطلب"]].map(([framework, use]) => ({ framework: framework!, use: use! })) },
      sources: [],
    } };
  },

  async direction(_prompt, { brief: b }) {
    const name = b.business_name ?? "البراند", value = num(b.order_value, 500), orders = Math.max(10, num(b.current_sales, 40)), ads = num(b.ad_budget, 0), branch = !!b.branch_visits;
    const scenario = (title: string, grow: number, visits: number, visit_rate: number) => ({ name: title, orders: Math.round(orders * 3 * grow), order_value: value, visits: branch ? visits : 0, visit_rate, visit_value: value, basis: "مثال: نسبة من رقمك الشهري الحالي ومتوسط طلبك" });
    return { value: {
      positioning: { headline: `${name} = الاطمئنان`, word: "الاطمئنان", statement: `لـ ${b.audience || "اللي عايز يشتري صح من أول مرة"}، ${name} هو الاختيار اللي بيطمنك قبل ما تدفع.`, promise: "تعرف كل حاجة قبل ما تشتري.", proofs: [b.guarantee || "ضمان مكتوب", b.differentiator || "خبرة في المجال", "تجارب عملاء حقيقية"], tone: b.tone || "ودود ومباشر" },
      personas: { headline: "3 ناس بنكلمهم بالاسم", cards: [
        { name: "المستعجل", age: "25 لـ 34", job: "موظف، وقته قليل", goal: "يخلص الموضوع في رسالة", pain: "محدش بيرد عليه", channel: "Instagram وواتساب", message: "ابعت رسالة، والباقي علينا" },
        { name: "المقارن", age: "30 لـ 45", job: "بيسأل 3 أماكن قبل ما يشتري", goal: "أحسن قيمة للفلوس", pain: "أسعار مش واضحة", channel: "Facebook وجوجل", message: "السعر والضمان قدامك من الأول" },
        { name: "الراجع", age: "28 لـ 50", job: "اشترى قبل كده", goal: "نفس المستوى كل مرة", pain: "بيتنسي بعد الشراء", channel: "واتساب", message: "فاكرينك، وعندنا حاجة تناسبك" }] },
      idea: { slogan: "اطمن الأول", line: "كل قطعة محتوى بتجاوب على سؤال كان هيأخر الشراء.", chapters: [{ title: "اسأل براحتك", text: "نفتح كل الأسئلة ونجاوب" }, { title: "جرب واتأكد", text: "تجربة وضمان في الموسم" }, { title: "قول لغيرك", text: "العميل الراضي يجيب غيره" }] },
      phases: [{ name: "التجهيز", from_week: 0, to_week: 0, focus: "صلاحيات، تصوير، تتبع" }, { name: "الإطلاق", from_week: 1, to_week: 4, focus: "نعرف الناس بينا ونجاوب الأسئلة" }, { name: "النمو الموسمي", from_week: 5, to_week: 9, focus: "عروض مرتبطة بالمواسم" }, { name: "التحويل والولاء", from_week: 10, to_week: 13, focus: "عملاء راجعين وترشيحات" }],
      goals: { headline: "مؤشرات نقدر نشوفها كل أسبوع", rows: [{ goal: "وعي", metric: "ناس جديدة شافت المحتوى", target: "يتحدد بعد أول 14 يوم" }, { goal: "تفاعل", metric: "حفظ ومشاركة لكل قطعة", target: "أعلى من متوسط الصفحة الحالي" }, { goal: "خدمة", metric: "وقت الرد على الرسايل", target: "أقل من 15 دقيقة" }] },
      sales: { headline: "3 سيناريوهات، والأرقام مكشوفة", scenarios: [scenario("متحفظ", 1.1, 90, 20), scenario("متوقع", 1.3, 150, 25), scenario("متفائل", 1.6, 220, 30)], months: [{ month: 1, online: 25, branches: 25 }, { month: 2, online: 35, branches: 35 }, { month: 3, online: 40, branches: 40 }] },
      investment: { headline: "الفلوس رايحة فين", ads: [1, 2, 3].map((month) => ({ month, amount: ads })), one_time: [], included: ["الخطة والمتابعة", "كتابة المحتوى", "التصميم", "الإشراف على الإعلانات"], excluded: ["التصوير والمونتاج: بحجز منفصل", "فلوس الإعلانات نفسها", "بناء الموقع", "أجور المؤثرين"] },
      assumptions: ["دي أرقام تجريبية من إجاباتك، مش توقعات حقيقية.", ...(ads ? [] : ["ميزانية الإعلانات لسه متحددتش."])],
    } };
  },

  async execution(_prompt, { brief: b, posts_per_month: n, reels_per_month: reels, shoots_per_month }) {
    const designs = Math.floor((n - reels) / 2);
    const week = (i: number) => i === 0 ? ["تصوير أول دفعة، وتجهيز الردود الجاهزة", "تركيب التتبع وتجهيز الحملات"]
      : i <= 4 ? [["ريل تعريفي وأكتر سؤال بيتسأل", "من جوه المكان وكواليس الشغل", "أول تجربة عميل", "مراجعة الشهر وتكرار الأنجح"][i - 1]!, i === 2 ? "إعادة ضبط بعد 14 يوم" : "وعي لجمهور جديد"]
      : i <= 9 ? [i % 2 ? "محتوى الموسم مع الأكتر مبيعا" : "مقارنة وإجابات على التردد", "إعادة استهداف اللي اتفاعل"] : [i === 13 ? "حصاد الـ 90 يوم وخطة الربع الجاي" : "ترشيحات العملاء وعرض الراجعين", "تحويل للي زار أو سأل"];
    return { value: {
      website: { headline: "صفحة بتبيع قبل ما تتجمل", groups: [{ title: "التسوق", items: ["السعر واضح في كل منتج", "طلب في 3 خطوات"] }, { title: "الاطمئنان", items: ["الضمان في أول الصفحة", "زرار واتساب ثابت"] }, { title: "الثقة", items: ["تقييمات حقيقية", "سياسة استبدال مكتوبة"] }],
        rows: [{ topic: "المنصة والدومين", detail: b.links || LATER }, { topic: "الدفع والشحن", detail: b.payment_delivery || LATER }, { topic: "التتبع", detail: "Meta Pixel وCAPI وGA4 من أول يوم" }] },
      content: { headline: `${n} قطعة في الشهر، وكل واحدة ليها شغلانة`, mix: [{ format: "ريل" as const, count: reels }, { format: "كاروسيل" as const, count: designs }, { format: "تصميم" as const, count: n - reels - designs }].filter((x) => x.count), rule: "تصوير الشهر في زيارة واحدة، ومفيش قطعة بتنزل من غير موافقتك." },
      pillars: [
        { name: "أسئلة العملاء", percent: 30, purpose: "نشيل التردد", examples: "إجابات قصيرة على أكتر الأسئلة" },
        { name: "من جوه المكان", percent: 25, purpose: "نبني ثقة", examples: "كواليس الشغل، يوم مع الفريق" },
        { name: "المنتج في الاستخدام", percent: 25, purpose: "نحول الاهتمام لشراء", examples: "تجربة كاملة من الأول للآخر" },
        { name: "عملاء حقيقيين", percent: 20, purpose: "دليل من غيرنا", examples: "تجربة عميل بموافقته" },
      ],
      channels: [{ platform: "Instagram", role: "القناة الأساسية للريلز والتصميمات" }, { platform: "TikTok", role: "الوصول لناس جديدة" }, { platform: "Facebook", role: "الإعلانات والرسايل" }],
      reels: [["السؤال رقم 1", "أول سؤال بنسمعه كل يوم...", "حد من الفريق بيجاوب للكاميرا"], ["قبل ما تدفع", "استنى، ما تدفعش قبل ما تتأكد من دي", "3 حاجات تتأكد منها"], ["من ورا الكواليس", "محدش بيشوف الجزء ده", "لقطات تجهيز الطلب"], ["بكام؟", "السعر كام؟ هقولك وليه", "السعر وتفصيله على الشاشة"], ["أول مرة", "دي أول مرة تجرب عندنا", "رد فعل عميل بموافقته"], ["غلطة شائعة", "أغلب الناس بتغلط في دي", "الغلط والصح جنب بعض"]].map(([title, hook, idea]) => ({ title: title!, hook: hook!, idea: idea! })),
      weeks: Array.from({ length: 14 }, (_, i) => { const [content, ads] = week(i); return { week: i, content: content!, ads: ads! }; }),
      ads: { headline: "كل جنيه ليه مرحلة", split: [{ platform: "Meta (Instagram وFacebook)", percent: 70 }, { platform: "TikTok", percent: 20 }, { platform: "Google", percent: 10 }],
        stages: [{ stage: "See", audience: "ناس جديدة في مناطق الخدمة", creative: "أسرع ريلز" }, { stage: "Think", audience: "اللي اتفرج أو زار الصفحة", creative: "أسئلة ومقارنات" }, { stage: "Do", audience: "اللي سأل أو ساب الطلب", creative: "العرض والضمان" }],
        funnel: [{ month: 1, see: 60, think: 25, do: 15 }, { month: 2, see: 40, think: 30, do: 30 }, { month: 3, see: 30, think: 30, do: 40 }] },
      influencers: { headline: "ناس قريبة من العميل، مش مشاهير", rows: [{ type: "3 صناع محتوى محليين", task: "تجربة كاملة قدام الكاميرا", offer: "منتج وكود خصم باسمه" }, { type: "عملاء حاليين", task: "تقييم مصور", offer: "هدية في الطلب الجاي" }] },
      branches: b.branch_visits ? ["كود خصم مختلف لكل فرع", "سؤال كل زائر: عرفتنا منين؟", "طلب تقييم جوجل بعد الشراء"] : [],
      whatsapp: [[0, "شكرا إنك اخترتنا. لو احتجت أي حاجة إحنا هنا."], [3, "كله تمام مع طلبك؟"], [10, "رأيك يهمنا، تقدر تقيمنا من هنا."], [30, "عندنا حاجة تليق على اللي اخدته."], [45, "رشحنا لحد، وليكم إنتوا الاتنين هدية."]].map(([day, message]) => ({ day: day as number, message: message as string })),
      measurement: ["لينك UTM لكل قناة", "كود خصم لكل قناة وفرع", "شيت لطلبات الواتساب", "تقرير كل أسبوع", "مراجعة كل شهر", "إعادة ضبط الأرقام بعد أول 14 يوم"],
      risks: [{ risk: "الرد يتأخر", answer: "ردود جاهزة ومسؤول واضح" }, { risk: "الإعلان يغلى في الموسم", answer: "نبدأ قبل الموسم بأسبوعين" }, { risk: "الطلبات تزيد عن الطاقة", answer: "نوقف الإعلان على المنتج اللي خلص" }],
      next_steps: ["اعتمد الخطة أو اطلب تعديل", "وصّل حساباتك بصلاحية شريك", "احجز تصوير أو صوّر بموبايلك", "أكّد متوسط الطلب وعدد الطلبات"],
      shoots: (shoots_per_month ? [1, 2, 3] : []).map((month) => ({ month, sessions: Math.min(1, shoots_per_month), reason: "تصوير ريلز الشهر في زيارة واحدة" })),
    } };
  },

  async content(_prompt, { project, strategy, sessions, slots, from, photos }) {
    const name = project.brief.business_name ?? "المكان", styles = ["color", "light", "dark"] as const;
    return { value: { items: slots.map(({ reel }, k): ContentDraft => {
      const i = from + k, pillar = strategy.pillars[i % strategy.pillars.length]!, filmed = reel && sessions > 0, carousel = !reel && i % 4 === 1;
      return {
        platform: i % 4 === 3 ? "TikTok" : "Instagram", format: reel ? "ريل" : carousel ? "كاروسيل" : "تصميم",
        pillar: pillar.name, title: `${pillar.name}: فكرة ${i + 1}`, hook: "أول سؤال بنسمعه كل يوم...",
        script: "", reel: reel ? {
          stage: STAGES[Math.floor(i / 2) % 4]!, why: "السؤال ده بيوقف ناس كتير قبل ما تشتري",
          hook_show: `لقطة قريبة من جوه ${name}، والإيد داخلة الكادر`, hooks: ["استنى، ما تدفعش قبل ما تسأل السؤال ده", "3 من كل 5 رسايل بتوصلنا فيها نفس السؤال"],
          scenes: [{ seconds: 6, say: "الناس بتسأل: هو ليه سعركم مختلف؟", show: "حد من الفريق بيتكلم للكاميرا وهو شغال", screen: "ليه السعر مختلف؟" },
            { seconds: 8, say: "عشان اللي بتاخده هنا بنعمله بإيدينا كل يوم.", show: "لقطات سريعة من التجهيز", screen: "كل يوم من الأول" },
            { seconds: 7, say: "والفرق ده بتلاحظه من أول مرة.", show: "رد فعل عميل بموافقته", screen: "" }],
          cta: "اكتبلنا سؤالك في الكومنتات وهنرد عليك بفيديو.", cta_show: `الفريق قدام اسم ${name}`,
        } : null,
        caption: `عندك نفس السؤال؟ اكتبه في التعليقات وفريق ${name} هيرد عليك.`,
        hashtags: ["#تجربة", "#مصر", "#القاهرة", "#محتوى_تجريبي"],
        design_brief: reel ? "قطع سريع، ترجمة على الشاشة، موسيقى هادية." : "",
        needs_shoot: filmed, shot_list: reel ? ["لقطة واسعة للمكان", "لقطة قريبة للتفاصيل", "حد من الفريق بيتكلم للكاميرا"] : [],
        design: {
          template: GENERAL[i % GENERAL.length]!, style: styles[i % 3]!, photo: photos.length && i % 2 === 0 ? photos[i % photos.length]! : null, cta: reel ? "" : "ابعتلنا رسالة",
          slides: carousel ? [{ big: "", title: "3 حاجات اسأل عنها قبل ما تشتري", lines: [] }, { big: "1", title: "السعر شامل إيه؟", lines: ["اسأل عن التوصيل والضمان"] },
            { big: "2", title: "لو ما عجبنيش؟", lines: ["اتأكد من سياسة الاستبدال"] }, { big: "3", title: "مين هيرد عليا بعد البيع؟", lines: ["رقم واضح", "ورد في نفس اليوم"] }]
            : reel ? [{ big: "", title: "أول سؤال بنسمعه كل يوم", lines: [] }]
            : i % 3 === 0 ? [{ big: "15", title: "دقيقة وبنرد على رسالتك", lines: ["في مواعيد الشغل كل يوم"] }] : [{ big: "", title: `ليه الناس بترجع لـ ${name}؟`, lines: ["نفس المستوى كل مرة", "سعر واضح من الأول", "حد بيرد عليك"] }],
        },
      };
    }) } };
  },

  async rewrite(_prompt, item, instructions) {
    const design = { template: "classic" as const, ...(item.design ?? { style: "color" as const, photo: null, slides: [{ big: "", title: item.title, lines: [] }], cta: "" }) };
    const reel = item.reel && { ...item.reel, why: `${item.reel.why} (تعديل تجريبي)` };
    return { value: { ...item, design, reel, caption: `${item.caption}\n\n(تعديل تجريبي: ${instructions})` } };
  },
};
