import type { Metadata } from "next";
import { Answer } from "@/components/answer";
import { Empty, StrategyView, Tag } from "@/components/ui";
import { requireClient } from "@/lib/session";
import { latestStrategy } from "@/lib/workflow";
import { answerPlan } from "../actions";

export const metadata: Metadata = { title: "الخطة" };
export default async function Page() {
  const { project: p } = await requireClient();
  const s = await latestStrategy(p.id);
  // A draft is still the team's: the client sees it only once it is sent.
  if (!s || s.status === "draft") return <><h1>خطة 3 شهور</h1><Empty title="الخطة لسه بتتجهز">
    <p>{!p.brief_completed_at ? "كمل ملف نشاطك الأول، وعليه هنبني الخطة." : p.status !== "active" ? "ملفك وصلنا. بعد تفعيل الاشتراك هنبدأ في الخطة." : "فريق مارس بيراجعها قبل ما توصلك."}</p></Empty></>;
  return (
    <>
      <div className="title"><h1>خطة 3 شهور</h1><Tag status={s.status} client /></div>
      {s.status === "changes_requested" && <p className="notice"><b>ملاحظتك:</b> {s.client_note}</p>}
      <StrategyView data={s.data} />
      {s.status === "client_review" && <Answer action={answerPlan} id={s.id} yes="اعتمد الخطة" no="محتاجة تعديل" ask="إيه اللي تحب يتغير؟" />}
    </>
  );
}
