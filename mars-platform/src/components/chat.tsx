"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";

export type Line = { role: "user" | "assistant"; content: string };

/** `send` answers with the reply or an error; a message that fails goes back into the box. */
export function Chat({ hello, messages, send, hint }: {
  hello: string; messages: Line[]; hint: string; send: (message: string) => Promise<{ error: string } | { reply: string }>;
}) {
  const [lines, setLines] = useState(messages);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [lines, busy]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    setText(""); setError(""); setBusy(true);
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
        <textarea aria-label="رسالتك" value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={4000} placeholder="اكتب إجابتك"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form!.requestSubmit(); } }} />
        <button className="btn primary" disabled={busy || !text.trim()}>ابعت</button>
      </form>
      <p className="hint">{hint}</p>
    </section>
  );
}
