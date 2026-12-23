import Link from "next/link";
import { KeepFresh } from "@/components/forms";
import { pieces } from "@/lib/count";
import { rows } from "@/lib/db";
import { requireClient } from "@/lib/session";
import type { Channel, Shoot } from "@/lib/types";
import { getItems, getMessages, latestJobs, latestStrategy, pendingPayment } from "@/lib/workflow";

export default async function Home() {
  const { user, project: p } = await requireClient();
  const [strategy, items, shoots, channels, jobs, messages, payment] = await Promise.all([
    latestStrategy(p.id), getItems(p.id), rows<Shoot>("select * from shoots where project_id = $1", [p.id]),
    rows<Channel>("select * from channels where project_id = $1", [p.id]), latestJobs(p.id), getMessages(p.id), pendingPayment(p.id)]);
  const toReview = items.filter((i) => i.status === "client_review").length;
  const published = items.filter((i) => i.status === "published").length;
  const shoot = shoots.find((s) => s.status === "proposed");
  const working = jobs.some((j) => j.status === "running");
  const planReady = strategy && strategy.status !== "draft";

  // What only the client can do now, most blocking first.
  const next: [text: string, href: string, button: string][] = [];
  if (!p.brief_completed_at) next.push([strategy ? "فيه أسئلة جديدة عن نشاطك. جاوب عليها، والخطة هتتكتب من جديد على إجاباتك." : "احكيلنا عن نشاطك. على أساس إجاباتك هنبني الخطة.", "/app/interview", messages.length ? "كمل الجلسة" : "ابدأ الجلسة"]);
  if (p.brief_completed_at && p.status === "lead" && !payment) next.push(["ملفك جاهز. اختار باقتك، والخطة تتكتب فور تأكيد الدفع.", "/app/subscribe", "اختار الباقة"]);
  if (strategy?.status === "client_review" && p.brief_completed_at) next.push(["خطة الـ 90 يوم جاهزة ومستنية رأيك.", "/app/plan", "راجع الخطة"]);
  if (toReview) next.push([`${pieces(toReview)} من المحتوى في انتظار رأيك.`, "/app/content", "راجع المحتوى"]);
  if (shoot) next.push(["فيه ميعاد تصوير محتاج تأكيدك.", "/app/shoots", "شوف الميعاد"]);
  if (strategy?.status === "approved" && (!channels.length || channels.some((c) => c.access === "none"))) next.push(["وصّل حسابات السوشيال ميديا عشان نقدر ننشر.", "/app/accounts", "وصّل الحسابات"]);

  const steps: [title: string, detail: string, done: boolean][] = [
    ["ملف النشاط", p.brief_completed_at ? "اتعتمد" : "جلسة أسئلة عن نشاطك", !!p.brief_completed_at],
    ["الاشتراك", p.status === "active" ? p.package_name || "مفعل" : p.status === "paused" ? "متوقف حاليا" : payment ? "بنأكد الدفع" : "اختار باقتك وادفع", p.status === "active"],
    ["خطة 90 يوم", strategy?.status === "approved" ? "اعتمدتها" : planReady ? strategy.status === "client_review" ? "مستنية رأيك" : "بنعدّلها" : "بتتكتب فور تأكيد الدفع", strategy?.status === "approved"],
    ["المحتوى", items.length ? `${items.filter((i) => ["approved", "published"].includes(i.status)).length} معتمد من ${items.length}` : "سكريبتات وتصميمات وكابشنز", items.length > 0 && items.every((i) => ["approved", "published"].includes(i.status))],
    ["التصوير", shoots.length ? `${shoots.filter((s) => s.status === "done").length} من ${shoots.length} جلسات خلصت` : "فريق مارس بينزل يصور معاك", shoots.length > 0 && shoots.every((s) => s.status === "done")],
    ["النشر", published ? `${published} اتنشر` : "بعد ما تعتمد المحتوى", published > 0],
  ];
  return (
    <>
      {(working || payment) && <KeepFresh />}
      <h1>أهلا {user.name}</h1>
      <section className="next">
        {next.length ? <>
          <p>{next[0]![0]}</p><Link className="btn primary" href={next[0]![1]}>{next[0]![2]}</Link>
          {next.length > 1 && <ul>{next.slice(1).map(([t, h, b]) => <li key={h}><span>{t}</span><Link href={h}>{b}</Link></li>)}</ul>}
        </> : <p>{working ? "الذكاء الاصطناعي شغال على حسابك دلوقتي." : payment ? "بنأكد الدفع. أول ما يتأكد هنبدأ في خطتك." : "مفيش حاجة مطلوبة منك دلوقتي."} لو عندك سؤال، <Link href="/app/chat">كلم مدير حسابك</Link>.</p>}
      </section>
      <h2>وصلنا لفين</h2>
      <ol className="journey">{steps.map(([t, d, done]) => <li key={t} data-done={done || undefined}><b>{t}</b><span>{d}</span>{done && <span className="sr">خلصت</span>}</li>)}</ol>
    </>
  );
}
