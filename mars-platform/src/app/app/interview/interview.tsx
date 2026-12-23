"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ActionForm } from "@/components/forms";
import { BRIEF_FIELDS, type Brief } from "@/lib/schemas";
import { chat, saveBrief } from "../actions";

type Line = { role: "user" | "assistant"; content: string };
const HELLO = "أهلا بيك في مارس. هسألك كام سؤال عن نشاطك عشان نبني خطتك على أساس صح. نبدأ: احكيلي نشاطك إيه واسمه إيه؟";

export function Interview({ messages, brief: saved }: { messages: Line[]; brief: Brief }) {
  const [lines, setLines] = useState<Line[]>(messages.map(({ role, content }) => ({ role, content })));
  const [brief, setBrief] = useState(saved);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [lines, busy]);

  const known = BRIEF_FIELDS.filter((f) => brief[f.key]?.trim()).length;
  const missing = BRIEF_FIELDS.filter((f) => f.required && !brief[f.key]?.trim());

  async function send(e: FormEvent) {
    e.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    setText(""); setError(""); setBusy(true);
    setLines((l) => [...l, { role: "user", content: message }]);
    let failed = "";
    try {
      const result = await chat(message);
      if ("error" in result) failed = result.error;
      else { setLines((l) => [...l, { role: "assistant", content: result.reply }]); setBrief(result.brief); }
    } catch { failed = "الرسالة ما وصلتش. جرب تاني."; }
    if (failed) { setError(failed); setText(message); setLines((l) => l.slice(0, -1)); }
    setBusy(false);
  }

  return (
    <>
      <h1>جلسة التعارف</h1>
      <div className="interview">
        <section className="chat" aria-label="المحادثة">
          <div className="lines" ref={list} aria-live="polite">
            <p className="them">{HELLO}</p>
            {lines.map((l, i) => <p key={i} className={l.role === "user" ? "me" : "them"}>{l.content}</p>)}
            {busy && <p className="them typing"><span className="sr">بيكتب</span><i /><i /><i /></p>}
          </div>
          {error && <p role="alert" className="error">{error}</p>}
          <form onSubmit={send}>
            <textarea aria-label="رسالتك" value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={4000} placeholder="اكتب إجابتك"
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form!.requestSubmit(); } }} />
            <button className="btn primary" disabled={busy || !text.trim()}>ابعت</button>
          </form>
          <p className="hint">ما تكتبش باسورد أو بيانات دفع هنا. ربط الحسابات ليه صفحة لوحده.</p>
        </section>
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
