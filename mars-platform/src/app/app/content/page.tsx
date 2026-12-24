import type { Metadata } from "next";
import Link from "next/link";
import { Answer } from "@/components/answer";
import { ActionForm, KeepFresh } from "@/components/forms";
import { Empty, ItemBody, ItemHead, lookOf, Working } from "@/components/ui";
import { pieces } from "@/lib/count";
import { requireClient } from "@/lib/session";
import { getItems, getMedia, latestJobs } from "@/lib/workflow";
import { answerContent, setPhoto } from "../actions";

export const metadata: Metadata = { title: "المحتوى" };
export default async function Page() {
  const { project: p } = await requireClient();
  const [all, jobs, media] = await Promise.all([getItems(p.id), latestJobs(p.id), getMedia(p.id)]);
  const brand = lookOf(p, media);
  const items = all.filter((i) => i.status !== "draft");
  const waiting = items.filter((i) => i.status === "client_review").length;
  return (
    <>
      <h1>المحتوى</h1>
      <Working jobs={jobs} kind="content" label="بنكتب محتوى الشهر" />
      {jobs.some((j) => j.kind === "rewrite" && j.status === "running") && <KeepFresh />}
      {!items.length && !jobs.some((j) => j.kind === "content" && j.status === "running") && <Empty title="لسه مفيش محتوى للمراجعة"><p>بعد ما تعتمد الخطة محتوى أول شهر هيتكتب ويوصلك هنا.</p></Empty>}
      {items.length > 0 && (!brand.logo || !brand.colors.length) && <p className="notice">التصميمات طالعة من غير هويتك كاملة. <Link href="/app/brand">ضيف اللوجو والألوان</Link> وهتتحدث لوحدها.</p>}
      {waiting > 1 && <div className="toolbar"><p>{pieces(waiting)} في انتظار رأيك</p>
        <ActionForm action={answerContent} submit="اعتمد الكل" tone="quiet" ask={`تعتمد ${pieces(waiting)} مرة واحدة؟`}><input type="hidden" name="approve" value="yes" /></ActionForm></div>}
      {[1, 2, 3].map((m) => {
        const list = items.filter((i) => i.month === m);
        return list.length > 0 && <section key={m}><h2>الشهر {m}</h2><div className="items">{list.map((i) => (
          <details key={i.id}><ItemHead item={i} client /><ItemBody item={i} brand={brand} />
            {i.status === "changes_requested" && <p className="notice"><b>ملاحظتك:</b> {i.client_note}</p>}
            {i.status === "client_review" && i.design && (brand.photos.length > 0
              ? <ActionForm action={setPhoto} submit="غيّر الصورة" tone="quiet" className="row pick"><input type="hidden" name="id" value={i.id} />
                <label>صورة التصميم<select name="photo" defaultValue={i.design.photo ?? ""}><option value="">من غير صورة</option>{brand.photos.map((x) => <option key={x.id} value={x.id}>{x.note || "صورة من غير وصف"}</option>)}</select></label></ActionForm>
              : <p className="hint">عايز صورة حقيقية في التصميم؟ <Link href="/app/brand">ارفع صورك</Link> وارجع اختارها من هنا.</p>)}
            {i.status === "client_review" && <Answer action={answerContent} id={i.id} yes="اعتمد" no="محتاج تعديل" ask="إيه اللي تحب يتغير؟" />}
          </details>))}</div></section>;
      })}
    </>
  );
}
