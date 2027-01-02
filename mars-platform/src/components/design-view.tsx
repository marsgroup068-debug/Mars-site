"use client";
import "@fontsource-variable/cairo/wght.css";
import "@fontsource-variable/alexandria/wght.css";
import "@fontsource-variable/el-messiri/wght.css";
import { useEffect, useRef, useState } from "react";
import type { Design } from "@/lib/schemas";
import { draw, sizeOf, type BrandLook } from "./draw";

/** The finished design, drawn when it scrolls into view. */
export function DesignView({ design, format, brand, title, thumb }: { design: Design; format: string; brand: BrandLook; title: string; thumb?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null), [at, setAt] = useState(0), [state, setState] = useState("");
  const total = design.slides.length, index = Math.min(at, total - 1), [w, h] = sizeOf(format);
  const look = JSON.stringify([design, brand]);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const seen = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { seen.disconnect(); void draw(el, design, format, brand, index, thumb ? 0.45 : 0.6); } }, { rootMargin: "200px" });
    seen.observe(el);
    return () => seen.disconnect();
    // The same design arrives as a new object on every refresh, so its content is compared instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [look, format, index, thumb]);
  async function download() {
    setState("لحظة...");
    try {
      for (let i = 0; i < total; i++) {
        const full = document.createElement("canvas");
        await draw(full, design, format, brand, i, 1);
        const blob = await new Promise<Blob | null>((done) => full.toBlob(done, "image/png"));
        if (!blob) throw new Error("no image");
        const a = document.createElement("a"), url = URL.createObjectURL(blob);
        a.href = url; a.download = `${title.replace(/[\\/:*?"<>|]/g, " ").trim()}${total > 1 ? ` ${i + 1}` : ""}.png`; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        await new Promise((done) => setTimeout(done, 350)); // browsers drop downloads that start together
      }
      setState("");
    } catch { setState("التصميم ما نزلش. جرب تاني."); }
  }
  const alt = design.slides[index]!;
  if (thumb) return <canvas className="thumb" ref={canvas} width={w * 0.45} height={h * 0.45} aria-hidden />;
  return (
    <figure className="design">
      <canvas ref={canvas} width={w * 0.6} height={h * 0.6} role="img" aria-label={[alt.big, alt.title, ...alt.lines].filter(Boolean).join("، ")} />
      {total > 1 && <div className="turn"><button type="button" className="btn quiet" disabled={index === 0} onClick={() => setAt(index - 1)}>اللي قبله</button><span>{index + 1} من {total}</span><button type="button" className="btn quiet" disabled={index === total - 1} onClick={() => setAt(index + 1)}>اللي بعده</button></div>}
      <button type="button" className="btn quiet" disabled={state === "لحظة..."} onClick={download}>{state === "لحظة..." ? state : format === "ريل" ? "نزّل الغلاف" : "نزّل التصميم"}</button>
      {state && state !== "لحظة..." && <span className="error" role="status">{state}</span>}
    </figure>
  );
}

export function CopyPost({ text, label = "انسخ الكابشن والهاشتاجات" }: { text: string; label?: string }) {
  const [said, say] = useState("");
  return <button type="button" className="btn quiet" onClick={() => navigator.clipboard.writeText(text).then(() => say("اتنسخ"), () => say("ما اتنسخش، انسخه بإيدك"))}><span role="status">{said || label}</span></button>;
}
