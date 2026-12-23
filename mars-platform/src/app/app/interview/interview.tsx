"use client";
import { useState } from "react";
import { Chat, type Line } from "@/components/chat";
import { BriefFields } from "@/components/brief-fields";
import { ActionForm } from "@/components/forms";
import { BRIEF_FIELDS, BRIEF_GROUPS, type Brief } from "@/lib/schemas";
import { chat, saveBrief } from "../actions";

const HELLO = "أهلا بيك في مارس. هسألك عن نشاطك، أسعارك، عملاءك، منافسينك وميزانيتك، عشان خطتك تطلع بأرقامك إنت. لو مش عارف رقم قول تقريبي. نبدأ: اسم نشاطك إيه؟";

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
          <ul className="topics">{BRIEF_GROUPS.map((g) => { const n = g.fields.filter((f) => brief[f.key]?.trim()).length, left = g.fields.some((f) => f.required && !brief[f.key]?.trim());
            return <li key={g.name} data-done={!left || undefined}><span>{g.name}</span><span>{n} من {g.fields.length}</span></li>; })}</ul>
          <p>{missing.length ? `ناقص ${missing.length} من الأساسيات. أقربهم: ${missing[0]!.label}.` : "الأساسيات كملت. راجع الخانات واعتمد الملف، أو كمل كلام لو عندك تفاصيل زيادة."}</p>
          {/* The key makes the fields pick up what the chat just learned. */}
          <details key={JSON.stringify(brief)} open={!missing.length}>
            <summary>راجع أو عدّل الخانات</summary>
            <ActionForm action={saveBrief} submit={missing.length ? "احفظ" : "اعتمد الملف"} className="stack">
              {!missing.length && <input type="hidden" name="complete" value="1" />}
              <BriefFields brief={brief} />
            </ActionForm>
          </details>
        </aside>
      </div>
    </>
  );
}
