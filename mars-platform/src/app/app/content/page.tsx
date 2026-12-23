import type { Metadata } from "next";
import { Answer } from "@/components/answer";
import { ActionForm } from "@/components/forms";
import { KeepFresh } from "@/components/forms";
import { Empty, ItemBody, ItemHead, Working } from "@/components/ui";
import { pieces } from "@/lib/count";
import { requireClient } from "@/lib/session";
import { getItems, latestJobs } from "@/lib/workflow";
import { answerContent } from "../actions";

export const metadata: Metadata = { title: "المحتوى" };
export default async function Page() {
  const { project: p } = await requireClient();
  const [all, jobs] = await Promise.all([getItems(p.id), latestJobs(p.id)]);
  const items = all.filter((i) => i.status !== "draft");
  const waiting = items.filter((i) => i.status === "client_review").length;
  return (
    <>
      <h1>المحتوى</h1>
      <Working jobs={jobs} kind="content" label="بنكتب محتوى الشهر" />
      {jobs.some((j) => j.kind === "rewrite" && j.status === "running") && <KeepFresh />}
      {!items.length && !jobs.some((j) => j.kind === "content" && j.status === "running") && <Empty title="لسه مفيش محتوى للمراجعة"><p>بعد ما تعتمد الخطة محتوى أول شهر هيتكتب ويوصلك هنا.</p></Empty>}
      {waiting > 1 && <div className="toolbar"><p>{pieces(waiting)} في انتظار رأيك</p>
        <ActionForm action={answerContent} submit="اعتمد الكل" tone="quiet" ask={`تعتمد ${pieces(waiting)} مرة واحدة؟`}><input type="hidden" name="approve" value="yes" /></ActionForm></div>}
      {[1, 2, 3].map((m) => {
        const list = items.filter((i) => i.month === m);
        return list.length > 0 && <section key={m}><h2>الشهر {m}</h2><div className="items">{list.map((i) => (
          <details key={i.id}><ItemHead item={i} client /><ItemBody item={i} />
            {i.status === "changes_requested" && <p className="notice"><b>ملاحظتك:</b> {i.client_note}</p>}
            {i.status === "client_review" && <Answer action={answerContent} id={i.id} yes="اعتمد" no="محتاج تعديل" ask="إيه اللي تحب يتغير؟" />}
          </details>))}</div></section>;
      })}
    </>
  );
}
