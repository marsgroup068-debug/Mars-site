import Link from "next/link";
import { Brand } from "@/components/ui";
import { counts } from "@/lib/count";
import { LEVELS } from "@/lib/levels";
import { getUser } from "@/lib/session";

const STEPS = [
  ["احكي للذكاء الاصطناعي", "يسألك زي أول جلسة مع وكالة: أسعارك، مبيعاتك، عملاءك، منافسينك، وعايز توصل لفين."],
  ["اشترك واستلم خطتك", "عرض كامل: منافسين، تموضع، أهداف بالأرقام، ميزانية، وخطة أسبوع بأسبوع. بيتكتب أول ما الدفع يتأكد."],
  ["راجع المحتوى", "سكريبتات الريلز، والتصميمات جاهزة بهويتك، ومع كل واحدة الكابشن والهاشتاجات. تعتمد أو تطلب تعديل من نفس المكان."],
  ["صوّر بطريقتك", "كل سكريبت مكتوب عشان تصوره بموبايلك. أو احجز فريق مارس ينزل يصور ويعمل المونتاج."],
  ["ننشر في الميعاد", "النشر على حساباتك في المواعيد، بصلاحية شريك."],
];
const ANSWERS = [
  ["إحنا فين؟", "السوق والمواسم، تشخيص نشاطك، مقارنة بالمنافسين وخريطة تموضع، الثغرات، وSWOT."],
  ["رايحين فين؟", "الكلمة اللي تمتلكها، شخصيات عملاءك، الفكرة الكبيرة، و3 سيناريوهات مبيعات حسبتها مكشوفة."],
  ["هنوصل إزاي؟", "الموقع، محاور المحتوى، 13 أسبوع بالتاريخ، توزيع الإعلانات، واتساب بعد الشراء، والقياس."],
];
const FAQ = [
  ["الذكاء الاصطناعي هيشتغل على حساباتي لوحده؟", "لا. هو اللي بيكتب الخطة والمحتوى وبينفذ تعديلاتك، بس مفيش قطعة بتتنفذ من غير موافقتك."],
  ["محتاجين باسورد صفحاتي؟", "لا. بتدينا صلاحية شريك من إعدادات المنصة، وتقدر تلغيها في أي وقت."],
  ["لو المحتوى ما عجبنيش؟", "اكتب ملاحظتك على القطعة نفسها، وترجعلك معدلة للمراجعة."],
  ["بدفع إمتى؟", "الحساب وجلسة التعارف مجانا. بعدها تختار باقتك، والخطة تبدأ تتكتب أول ما الدفع يتأكد."],
];

export default async function Landing() {
  const user = await getUser();
  const [href, cta] = user ? ["/app", "افتح حسابك"] : ["/signup", "ابدأ جلسة التعارف"];
  return (
    <div className="site">
      <div className="dark hero">
        <div className="planet" aria-hidden />
        <header><Brand /><Link href={user ? "/app" : "/login"}>{user ? "حسابك" : "دخول"}</Link></header>
        <div className="pitch">
          <h1>وكالة تسويق كاملة، من أول سؤال لحد النشر</h1>
          <p>الذكاء الاصطناعي بيسمعك، ويكتب خطة 90 يوم ومحتواها، ويرد عليك طول الطريق. ولو محتاج تصوير، فريق مارس ينزل لك.</p>
          <Link className="btn primary big" href={href!}>{cta}</Link>
        </div>
      </div>

      <section className="band"><h2>الشغل بيمشي إزاي</h2>
        <ol className="steps">{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>

      <section className="band levels"><h2>خطتك على قد مرحلتك</h2>
        <ol>{LEVELS.map((l) => <li key={l.level}><h3>{l.name}</h3><p className="aim">{l.goal}</p><p>مناسب ليك لو {l.fit}.</p>
          <ul>{l.focus.map((f) => <li key={f}>{f}</li>)}</ul><p className="per">{counts({ posts_per_month: l.reels + l.designs, reels_per_month: l.reels, shoots_per_month: l.shoots })} في الشهر</p></li>)}</ol></section>

      <section className="band asks"><div><h2>الخطة بتجاوب على 3 أسئلة</h2><p>وبتوصلك كعرض تقديمي تقدر تنزله PDF وتشاركه مع شركاءك.</p></div>
        <dl>{ANSWERS.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl></section>

      <section className="band sample"><div><h2>دي قطعة محتوى واحدة</h2>
        <p>كل قطعة بتوصلك كاملة: اللي هيتقال، واللي هيتكتب، واللي هيتصور. ده مثال توضيحي لكافيه.</p></div>
        <div className="card">
          <div className="title"><h3>ليه قهوتنا بتتأخر دقيقتين</h3><span className="tag wait">مستني رأيك</span></div>
          <h4>الهوك</h4><p>&quot;لو مستعجل، القهوة دي مش ليك.&quot;</p>
          <h4>السكريبت</h4><p>لقطة قريبة على المطحنة. الباريستا: &quot;بنطحن البن بعد ما تطلب، مش قبل.&quot; قطع على الصب البطيء، والعداد على الشاشة بيعد لحد دقيقتين.</p>
          <h4>الكابشن</h4><p>دقيقتين زيادة، وطعم تاني خالص. تحب قهوتك إزاي؟</p>
          <h4>اللقطات</h4><p>المطحنة من قريب، إيد الباريستا وهي بتصب، أول رشفة.</p>
        </div></section>

      <section className="band red"><h2>مين بيعمل إيه</h2>
        <div className="who">
          <div><h3>الذكاء الاصطناعي</h3><p>جلسة الأسئلة، الخطة، السكريبتات والتصميمات والكابشنز، قوايم اللقطات، التعديلات، والرد على أسئلتك.</p></div>
          <div><h3>فريق مارس</h3><p>النشر، والإشراف على الإعلانات الممولة، والتصوير والمونتاج لما تحجزهم.</p></div>
          <div><h3>إنت</h3><p>تحكي عن نشاطك، وتعتمد أو تطلب تعديل، وتأكد ميعاد التصوير.</p></div>
        </div></section>

      <section className="band"><h2>أسئلة بتتسأل</h2><div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>

      <footer className="dark band"><h2>أول جلسة على الموقع، ومجانا</h2><Link className="btn primary big" href={href!}>{cta}</Link><p>مارس بزنس سوليوشن</p></footer>
    </div>
  );
}
