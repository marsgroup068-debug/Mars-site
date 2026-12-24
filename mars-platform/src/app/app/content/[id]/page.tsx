import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Answer } from "@/components/answer";
import { ActionForm } from "@/components/forms";
import { ItemBody, lookOf, Tag, Working } from "@/components/ui";
import { showDate } from "@/lib/dates";
import { isFilm } from "@/lib/schemas";
import { requireClient } from "@/lib/session";
import { getItems, getMedia, latestJobs } from "@/lib/workflow";
import { answerContent, setPhoto } from "../../actions";

export const metadata: Metadata = { title: "مراجعة بوست" };
export default async function Page({ params }: PageProps<"/app/content/[id]">) {
  const { project: p } = await requireClient(), { id } = await params;
  const [all, jobs, media] = await Promise.all([getItems(p.id), latestJobs(p.id), getMedia(p.id)]);
  const item = all.find((i) => i.id === id && i.status !== "draft");
  if (!item) notFound();
  if (isFilm(item.format)) redirect(`/app/scripts/${id}`);
  const next = all.find((i) => i.id !== id && i.status === "client_review" && !isFilm(i.format)), brand = lookOf(p, media);
  return (
    <>
      <p className="back"><Link href="/app/content">كل البوستات</Link></p>
      <div className="title"><h1>{item.title}</h1><Tag status={item.status} client /></div>
      <p className="sub">{showDate(item.scheduled_on)}، {item.format} على <bdi>{item.platform}</bdi></p>
      {item.status === "changes_requested" && <><p className="notice"><b>ملاحظتك:</b> {item.client_note}</p><Working jobs={jobs.filter((j) => j.lock_key === `rewrite:${id}`)} kind="rewrite" label="بنعدّل البوست" /></>}
      <ItemBody item={item} brand={brand} />
      {item.status === "client_review" && item.design && (brand.photos.length > 0
        ? <ActionForm action={setPhoto} submit="غيّر الصورة" tone="quiet" className="row pick"><input type="hidden" name="id" value={id} />
          <label>صورة التصميم<select name="photo" defaultValue={item.design.photo ?? ""}><option value="">من غير صورة</option>{brand.photos.map((x) => <option key={x.id} value={x.id}>{x.note || "صورة من غير وصف"}</option>)}</select></label></ActionForm>
        : <p className="hint">عايز صورة حقيقية في التصميم؟ <Link href="/app/brand">ارفع صورك</Link> وارجع اختارها من هنا.</p>)}
      <div className="decide">
        {item.status === "client_review" && <Answer key={id} action={answerContent} id={id} yes="اعتمد" no="محتاج تعديل" ask="إيه اللي تحب يتغير؟" />}
        {next && <Link className={`btn ${item.status === "client_review" ? "quiet" : "primary"}`} href={`/app/content/${next.id}`}>اللي بعده</Link>}
      </div>
    </>
  );
}
