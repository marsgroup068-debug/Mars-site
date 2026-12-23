"use client";
import { useState } from "react";
import { Chat, type Line } from "@/components/chat";
import { ActionForm } from "@/components/forms";
import { BRIEF_FIELDS, type Brief } from "@/lib/schemas";
import { chat, saveBrief } from "../actions";

const HELLO = "أهلا بيك في مارس. هسألك كام سؤال عن نشاطك عشان نبني خطتك على أساس صح. نبدأ: احكيلي نشاطك إيه واسمه إيه؟";

export function Interview({ messages, brief: saved }: { messages: Line[]; brief: Brief }) {
  const [brief, setBrief] = useState(saved);

  const known = BRIEF_FIELDS.filter((f) => brief[f.key]?.trim()).length;
  const missing = BRIEF_FIELDS.filter((f) => f.required && !brief[f.key]?.trim());

  return (
    <>
      <h1>جلسة التعارف</h1>
      <div className="interview">
        <Chat hello={HELLO} messages={messages} hint="ما تكتبش باسورد أو بيانات دفع هنا. ربط الحسابات ليه صفحة لوحده."
          send={async (message) => { const r = await chat(message); if ("brief" in r) setBrief(r.brief); return r; }} />
        <aside>
          <h2>ملف نشاطك</h2>
          <p className="sub">{known} من {BRIEF_FIELDS.length} خانة</p>
          <div className="bar" aria-hidden><i style={{ width: `${(known / BRIEF_FIELDS.length) * 100}%` }} /></div>
          <p>{missing.length ? `لسه ناقص: ${missing.map((f) => f.label).join("، ")}.` : "الأساسيات كملت. راجع الخانات واعتمد الملف، أو كمل كلام لو عندك تفاصيل زيادة."}</p>
          {/* The key makes the fields pick up what the chat just learned. */}
          <details key={JSON.stringify(brief)} open={!missing.length}>
            <summary>راجع أو عدّل الخانات</summary>
            <ActionForm action={saveBrief} submit={missing.length ? "احفظ" : "اعتمد الملف"} className="stack">
              {!missing.length && <input type="hidden" name="complete" value="1" />}
              {BRIEF_FIELDS.map((f) => <label key={f.key}>{f.label}{f.required && " (أساسي)"}<textarea name={f.key} rows={2} defaultValue={brief[f.key] ?? ""} maxLength={3000} /></label>)}
            </ActionForm>
          </details>
        </aside>
      </div>
    </>
  );
}
