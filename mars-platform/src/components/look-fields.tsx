"use client";
import { useState } from "react";
import type { Design } from "@/lib/schemas";
import { suits, TEMPLATE_KEYS, TEMPLATES, type TemplateKey } from "@/lib/templates";
import { DesignView } from "./design-view";
import type { BrandLook } from "./draw";

/** The design's own words in every look, to pick from. Sits inside a form. */
export function LookFields({ design, format, brand }: { design: Design; format: string; brand: BrandLook }) {
  const [style, setStyle] = useState(design.style), [photo, setPhoto] = useState(design.photo ?? ""), [picked, pick] = useState<TemplateKey>(design.template ?? "classic");
  const keys = TEMPLATE_KEYS.filter((k) => k === picked || k === design.template || suits(k, design));
  return (
    <div className="looks">
      <div className="row"><label>الخلفية<select name="style" value={style} onChange={(e) => setStyle(e.target.value as Design["style"])}><option value="color">لون البراند</option><option value="light">فاتحة</option><option value="dark">غامقة</option></select></label>
        <label>صورة التصميم<select name="photo" value={photo} onChange={(e) => setPhoto(e.target.value)}><option value="">من غير صورة</option>{brand.photos.map((x) => <option key={x.id} value={x.id}>{x.note || "صورة من غير وصف"}</option>)}</select></label></div>
      <fieldset className="shelf"><legend>القالب</legend>{keys.map((k) => (
        <label key={k}><input type="radio" name="template" value={k} checked={picked === k} onChange={() => pick(k)} /><DesignView thumb design={{ ...design, style, photo: photo || null, template: k }} format={format} brand={brand} title="" /><span>{TEMPLATES[k].name}</span></label>))}</fieldset>
    </div>
  );
}

const SAMPLES: Partial<Record<TemplateKey, Design["slides"][number]>> = {
  number: { big: "24", title: "ساعة وطلبك عندك", lines: ["التوصيل لحد الباب"] }, ticket: { big: "20%", title: "على أول طلب", lines: ["لحد آخر الأسبوع"] },
  cards: { big: "", title: "قبل ما تختار", lines: ["اسأل عن الضمان", "قارن الخامة", "جرّب بنفسك"] }, chat: { big: "", title: "بتوصلوا لحد البيت؟", lines: ["أيوه، لكل المحافظات", "والدفع لما تستلم"] },
  quote: { big: "", title: "أول مرة ألاقي حد بيسمعني قبل ما يبيع", lines: [] },
};
/** Every look with example words, for the team's library. */
export function LookShelf({ brand }: { brand: BrandLook }) {
  return <ul className="wall">{TEMPLATE_KEYS.map((k, i) => <li key={k}>
    <DesignView thumb format="تصميم" title="" brand={brand} design={{ template: k, style: (["color", "light", "dark"] as const)[i % 3]!, photo: null, cta: "اطلب دلوقتي", slides: [SAMPLES[k] ?? { big: "", title: "الفرق بيبان من أول مرة", lines: ["خامة تعيش", "وتفاصيل تتشاف"] }] }} />
    <b>{TEMPLATES[k].name}</b><small>{TEMPLATES[k].use}</small></li>)}</ul>;
}
