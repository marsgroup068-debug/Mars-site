"use client";
import { useRef, useState, useTransition, type ReactNode } from "react";
import type { Action } from "@/lib/actions";
import { DEFAULT_COLORS, src } from "./draw";
import { ActionForm } from "./forms";

type Media = { id: string; kind: "logo" | "photo"; note: string };
/** Shrinks a photo in the browser, so phone pictures upload quickly. */
async function shrink(file: File, logo: boolean): Promise<Blob> {
  const img = await createImageBitmap(file).catch(() => { throw new Error("الملف ده مش صورة. ارفع PNG أو JPG."); });
  for (let side = logo ? 800 : 1600; side >= 300; side *= 0.75) {
    const k = Math.min(1, side / Math.max(img.width, img.height)), canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * k); canvas.height = Math.round(img.height * k);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, logo ? "image/png" : "image/jpeg", 0.85));
    if (blob && blob.size < 850_000) return blob;
  }
  throw new Error("الصورة كبيرة. جرب واحدة أصغر.");
}

/** An upload with its other fields. The picture is shrunk first. */
export function UploadForm({ action, logo = false, submit, children }: { action: Action; logo?: boolean; submit: string; children: ReactNode }) {
  const [state, setState] = useState<{ error?: string; ok?: string }>({}), [busy, start] = useTransition(), form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} className="stack" onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget), file = data.get("file") as File;
      if (busy || !file?.size) return;
      start(async () => {
        try {
          data.set("file", await shrink(file, logo), "image");
          const result = await action({}, data);
          setState(result);
          if (!result.error) form.current?.reset();
        } catch (err) { setState({ error: err instanceof Error && /[؀-ۿ]/.test(err.message) ? err.message : "الصورة ما اترفعتش. جرب تاني." }); }
      });
    }}>
      {children}
      <div className="submit-row"><button className="btn primary" disabled={busy}>{busy ? "بيترفع..." : submit}</button><span role="status" className={state.error ? "error" : "ok"}>{!busy && (state.error ?? state.ok)}</span></div>
    </form>
  );
}
function Upload({ kind, action, project }: { kind: "logo" | "photo"; action: Action; project?: string }) {
  return (
    <UploadForm action={action} logo={kind === "logo"} submit={kind === "logo" ? "ارفع اللوجو" : "ارفع الصورة"}>
      {project && <input type="hidden" name="project" value={project} />}<input type="hidden" name="kind" value={kind} />
      <label>{kind === "logo" ? "ملف اللوجو (يفضل PNG من غير خلفية)" : "الصورة"}<input name="file" type="file" accept="image/png,image/jpeg,image/webp" required /></label>
      {kind === "photo" && <label>فيها إيه؟<input name="note" required maxLength={300} placeholder="مثلا: طبق الفطار من فوق على ترابيزة خشب" /><small>الذكاء الاصطناعي بيختار الصورة على أساس الوصف ده</small></label>}
    </UploadForm>
  );
}

export function BrandKit({ media, colors, add, remove, save, project }: { media: Media[]; colors: string[]; add: Action; remove: Action; save: Action; project?: string }) {
  const logo = media.find((m) => m.kind === "logo"), photos = media.filter((m) => m.kind === "photo"), [main, second] = colors.length === 2 ? colors : DEFAULT_COLORS;
  const own = project && <input type="hidden" name="project" value={project} />;
  return (
    <div className="two">
      <section><h2>اللوجو</h2>{logo && <p className="logo-plate"><img src={src(logo.id)} alt="اللوجو الحالي" /></p>}<Upload kind="logo" action={add} project={project} />
        <h2>الألوان</h2>{colors.length !== 2 && <p className="hint">لسه ما اخترتش ألوانك، فالتصميمات طالعة بألوان مؤقتة.</p>}
        <ActionForm action={save} submit="احفظ الألوان" className="stack">{own}
          <div className="row"><label>الأساسي<input name="main" type="color" defaultValue={main} /></label><label>المساعد<input name="second" type="color" defaultValue={second} /></label></div></ActionForm></section>
      <section><h2>الصور</h2><p className="hint">صور حقيقية للمنتجات والمكان والفريق. لحد 30 صورة.</p>
        {photos.length > 0 && <ul className="photos">{photos.map((m) => <li key={m.id}><img src={src(m.id)} alt={m.note} loading="lazy" /><small>{m.note}</small>
          <ActionForm action={remove} submit="امسح" tone="danger" ask="تمسح الصورة؟ أي تصميم بيستخدمها هيطلع من غيرها.">{own}<input type="hidden" name="id" value={m.id} /></ActionForm></li>)}</ul>}
        <Upload kind="photo" action={add} project={project} /></section>
    </div>
  );
}
