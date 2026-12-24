import type { Metadata } from "next";
import Link from "next/link";
import { DesignView } from "@/components/design-view";
import { ActionForm, KeepFresh } from "@/components/forms";
import { Empty, lookOf, Tag, Working } from "@/components/ui";
import { showDay } from "@/lib/dates";
import { isFilm } from "@/lib/schemas";
import { requireClient } from "@/lib/session";
import { getItems, getMedia, latestJobs } from "@/lib/workflow";
import { answerContent } from "../actions";

export const metadata: Metadata = { title: "البوستات" };
export default async function Page() {
  const { project: p } = await requireClient();
  const [all, jobs, media] = await Promise.all([getItems(p.id), latestJobs(p.id), getMedia(p.id)]);
  const brand = lookOf(p, media), items = all.filter((i) => i.status !== "draft" && !isFilm(i.format)), waiting = items.filter((i) => i.status === "client_review");
  const writing = jobs.some((j) => j.kind === "content" && j.status === "running");
  return (
    <>
      <h1>البوستات</h1>
      <Working jobs={jobs} kind="content" label="بنكتب محتوى الشهر" />
      {jobs.some((j) => j.kind === "rewrite" && j.status === "running") && <KeepFresh />}
      {!items.length && !writing && <Empty title="تصميماتك هتظهر هنا"><p>أول ما تعتمد الخطة، بنجهز تصميمات أول شهر بالكابشن والهاشتاجات.</p><Link className="btn primary" href="/app/plan">افتح الخطة</Link></Empty>}
      {items.length > 0 && (!brand.logo || !brand.colors.length) && <p className="notice">التصميمات ناقصها هويتك. <Link href="/app/brand">ضيف اللوجو والألوان</Link> وهتتحدث لوحدها.</p>}
      {waiting.length > 0 && <div className="toolbar"><p>{waiting.length} مستنيين رأيك</p>
        <Link className="btn primary" href={`/app/content/${waiting[0]!.id}`}>ابدأ المراجعة</Link>
        {waiting.length > 1 && <ActionForm action={answerContent} submit="اعتمد الكل" tone="quiet" ask={`تعتمد ${waiting.length} بوست مرة واحدة؟`}><input type="hidden" name="approve" value="yes" /><input type="hidden" name="part" value="posts" /></ActionForm>}</div>}
      {[1, 2, 3].map((m) => {
        const list = items.filter((i) => i.month === m);
        return list.length > 0 && <section key={m}><h2>الشهر {m}</h2><ul className="wall">{list.map((i) => (
          <li key={i.id}><Link href={`/app/content/${i.id}`}>{i.design ? <DesignView thumb design={i.design} format={i.format} brand={brand} title={i.title} /> : <span className="blank">{i.hook}</span>}
            <b>{i.title}</b><small>{showDay(i.scheduled_on)}، {i.format}</small><Tag status={i.status} client /></Link></li>))}</ul></section>;
      })}
    </>
  );
}
