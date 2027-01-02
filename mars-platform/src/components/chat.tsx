"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useVoice } from "./voice";

export type Line = { role: "user" | "assistant"; content: string };

/** `send` answers with the reply or an error; a message that fails goes back into the box. */
export function Chat({ hello, messages, send, hint }: {
  hello: string; messages: Line[]; hint: string; send: (message: string) => Promise<{ error: string } | { reply: string }>;
}) {
  const [lines, setLines] = useState(messages);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const voice = useVoice((t) => setText(t.slice(0, 4000)), setError);
  const box = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [lines, busy]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    voice.stop(); setText(""); setError(""); setBusy(true);
    setLines((l) => [...l, { role: "user", content: message }]);
    let failed = "";
    try {
      const result = await send(message);
      if ("error" in result) failed = result.error;
      else setLines((l) => [...l, { role: "assistant", content: result.reply }]);
    } catch { failed = "الرسالة ما وصلتش. جرب تاني."; }
    if (failed) { setError(failed); setText(message); setLines((l) => l.slice(0, -1)); }
    setBusy(false);
  }
  return (
    <section className="chat" aria-label="المحادثة">
      <div className="lines" ref={list} aria-live="polite">
        <p className="them">{hello}</p>
        {lines.map((l, i) => <p key={i} className={l.role === "user" ? "me" : "them"}>{l.content}</p>)}
        {busy && <p className="them typing"><span className="sr">بيكتب</span><i /><i /><i /></p>}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <form onSubmit={onSubmit}>
        <button type="button" className={`mic${voice.on ? " on" : ""}`} aria-pressed={voice.on} aria-label={voice.on ? "وقّف التسجيل" : "اتكلم بدل الكتابة"} title={voice.on ? "وقّف التسجيل" : "اتكلم بدل الكتابة"} disabled={busy}
          onClick={() => { if (voice.on) { voice.stop(); box.current?.focus(); } else voice.start(text); }}>
          <svg viewBox="0 0 24 24" aria-hidden><path d={voice.on ? "M7 7h10v10H7z" : "M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3"} /></svg></button>
        <textarea ref={box} aria-label="رسالتك" value={text} onChange={(e) => { voice.stop(); setText(e.target.value); }} rows={2} maxLength={4000} placeholder={voice.on ? "سامعينك، اتكلم..." : "اكتب أو اتكلم"}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form!.requestSubmit(); } }} />
        <button className="btn primary" disabled={busy || !text.trim()}>ابعت</button>
      </form>
      <p className="hint" role="status">{voice.on ? "بنسمعك وبنكتب. لما تخلص دوس على المربع، راجع الكلام، وابعته." : "ممكن تتكلم بدل الكتابة: متصفحك بيحوّل الصوت لكتابة، وإحنا مش بنحفظ تسجيل."}</p>
      <p className="hint">{hint}</p>
    </section>
  );
}
