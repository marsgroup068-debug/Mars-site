import type { Metadata } from "next";
import Link from "next/link";
import { Answer } from "@/components/answer";
import { Empty, StrategyView, Tag, Working } from "@/components/ui";
import { requireClient } from "@/lib/session";
import { getMedia, latestJobs, latestStrategy } from "@/lib/workflow";
import { answerPlan } from "../actions";

export const metadata: Metadata = { title: "الخطة" };
export default async function Page() {
  const { project: p } = await requireClient();
  const [s, jobs, media] = await Promise.all([latestStrategy(p.id), latestJobs(p.id), getMedia(p.id)]);
  const busy = jobs.some((j) => j.kind === "strategy" && j.status === "running");
  // A draft is still the team's: the client sees it only once it is sent.
  if (!s || s.status === "draft") return <><h1>خطة 90 يوم</h1><Working jobs={jobs} kind="strategy" label="بنكتب خطتك" />{!busy && <Empty title="الخطة لسه بتتجهز">
    <p>{!p.brief_completed_at ? "كمل ملف نشاطك الأول، وعليه هنبني الخطة." : p.status !== "active" ? "الخطة بتتكتب فور تأكيد الدفع. اختار باقتك من صفحة الاشتراك." : "هتوصلك هنا أول ما تخلص."}</p></Empty>}</>;
  return (
    <>
      <div className="title"><h1>خطة 90 يوم</h1><Tag status={s.status} client /></div>
      {s.status === "changes_requested" && <p className="notice"><b>ملاحظتك:</b> {s.client_note}</p>}
      {s.status === "changes_requested" && <Working jobs={jobs} kind="strategy" label="بنعدل خطتك" />}
      <StrategyView row={s} project={p} />
      {!p.brief_completed_at && <p className="notice">فتحنا ملف نشاطك عشان تكمل أسئلة جديدة. لما تعتمده، الخطة هتتكتب من جديد عليه. <Link href="/app/interview">كمل الأسئلة</Link></p>}
      {s.status === "client_review" && <Working jobs={jobs} kind="strategy" label="بنكتب نسخة جديدة من خطتك" />}
      {s.status === "client_review" && !media.length && <p className="notice">قبل ما تعتمد الخطة، <Link href="/app/brand">ارفع اللوجو وصور منتجاتك</Link>. المحتوى والتصميمات بيبدأوا بعد الاعتماد على طول، وهيستخدموها.</p>}
      {s.status === "client_review" && !busy && p.brief_completed_at && <div className="decide"><Answer action={answerPlan} id={s.id} yes="اعتمد الخطة" no="محتاجة تعديل" ask="إيه اللي تحب يتغير؟" /></div>}
    </>
  );
}
