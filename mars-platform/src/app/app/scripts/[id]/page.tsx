import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Answer } from "@/components/answer";
import { CopyPost, DesignView } from "@/components/design-view";
import { FilmMode } from "@/components/film-mode";
import { ActionForm } from "@/components/forms";
import { filmParts, ScriptFields, scriptText, ScriptView } from "@/components/script-view";
import { lookOf, Tag, Working } from "@/components/ui";
import { showDate, showDateTime } from "@/lib/dates";
import { isFilm } from "@/lib/schemas";
import { requireClient } from "@/lib/session";
import { canEditScript, getItems, getMedia, getVersions, latestJobs } from "@/lib/workflow";
import { answerContent, changeHook, renewScript, restoreScript, saveScript, sendOwnVideo } from "../../actions";

export const metadata: Metadata = { title: "سكريبت" };
export default async function Page({ params }: PageProps<"/app/scripts/[id]">) {
  const { project: p } = await requireClient(), { id } = await params;
  const [all, jobs, media] = await Promise.all([getItems(p.id), latestJobs(p.id), getMedia(p.id)]);
  const item = all.find((i) => i.id === id && i.status !== "draft");
  if (!item) notFound();
  if (!isFilm(item.format)) redirect(`/app/content/${id}`);
  const [versions, open] = await Promise.all([getVersions(id, p.id), canEditScript(id, p.id)]);
  const next = all.find((i) => i.id !== id && i.status === "client_review" && isFilm(i.format)), brand = lookOf(p, media), hashtags = item.hashtags.join(" ");
  const own = <input type="hidden" name="id" value={id} />;
  return (
    <>
      <p className="back"><Link href="/app/scripts">كل السكريبتات</Link></p>
      <div className="title"><h1>{item.title}</h1><Tag status={item.status} client /></div>
      <p className="sub">{showDate(item.scheduled_on)} على <bdi>{item.platform}</bdi>{item.needs_shoot && "، بتصوير مارس"}</p>
      {item.status === "changes_requested" && <><p className="notice"><b>المطلوب:</b> {item.client_note}</p><Working jobs={jobs.filter((j) => j.lock_key === `rewrite:${id}`)} kind="rewrite" label="بنكتب نسخة جديدة" /></>}
      <div className="sheet">
        <div>
          <ScriptView item={item} swap={open ? changeHook : undefined} />
          <div className="decide">
            {item.status === "client_review" && <Answer key={id} action={answerContent} id={id} yes="اعتمد" no="محتاج تعديل" ask="إيه اللي تحب يتغير؟" />}
            {next && <Link className={`btn ${item.status === "client_review" ? "quiet" : "primary"}`} href={`/app/scripts/${next.id}`}>اللي بعده</Link>}
          </div>
          {item.status === "approved" && !item.needs_shoot && <div className="tools"><details open={!!item.asset_url}><summary>{item.asset_url ? "الفيديو وصلنا" : "صورته بنفسك؟ ابعت الفيديو"}</summary>
            <ActionForm action={sendOwnVideo} submit="ابعت الفيديو" className="stack">{own}<label>لينك الفيديو (Google Drive مثلا)<input name="url" dir="ltr" required defaultValue={item.asset_url} /></label><p className="hint">بننشره في ميعاده بالكابشن بتاعه. <Link href="/app/scripts/book">أو احجز فريق مارس يصوره</Link>.</p></ActionForm></details></div>}
          {open && <div className="tools">
            <details><summary>عدّل السكريبت بإيدك</summary>
              {/* The key refills the fields after the script changes some other way. */}
              <ActionForm key={versions[0]?.id} action={saveScript} submit="احفظ السكريبت" className="stack">{own}<ScriptFields item={item} /></ActionForm></details>
            <details><summary>اطلب نسخة أقوى</summary>
              <ActionForm action={renewScript} submit="اكتب نسخة جديدة" className="stack">{own}<label>عايز إيه يتغير؟ (اختياري)<textarea name="note" rows={2} maxLength={3000} placeholder="مثلا: هوك أجرأ، أو نفس الفكرة بس لناس أصغر في السن" /></label><p className="hint">بترجعلك للمراجعة، والنسخة الحالية بتفضل محفوظة.</p></ActionForm></details>
            {versions.length > 0 && <details><summary>النسخ القديمة ({versions.length})</summary><ul className="versions">{versions.map((v) => <li key={v.id}><span><b>{v.hook}</b><small>{showDateTime(v.created_at)}</small></span>
              <ActionForm action={restoreScript} submit="رجّعها" tone="quiet">{own}<input type="hidden" name="version" value={v.id} /></ActionForm></li>)}</ul></details>}
          </div>}
        </div>
        <aside>
          <div className="row">{item.reel && <FilmMode title={item.title} parts={filmParts(item.hook, item.reel)} />}<CopyPost text={scriptText(item)} label="انسخ السكريبت" /></div>
          {item.shot_list.length > 0 && <div><h2>اللقطات</h2><ul>{item.shot_list.map((s, i) => <li key={i}>{s}</li>)}</ul></div>}
          {item.design_brief && <div><h2>المونتاج</h2><p>{item.design_brief}</p></div>}
          <div><h2>الكابشن</h2><p className="pre">{item.caption}</p><p className="hash">{hashtags}</p><CopyPost text={`${item.caption}\n\n${hashtags}`} /></div>
          {item.design && <div><h2>غلاف الريل</h2><DesignView design={item.design} format={item.format} brand={brand} title={item.title} /></div>}
          {item.asset_url && <p><a href={item.asset_url} target="_blank" rel="noopener noreferrer">افتح الفيديو النهائي</a></p>}
        </aside>
      </div>
    </>
  );
}
