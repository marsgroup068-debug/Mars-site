"use client";
import { useEffect, useRef, useState } from "react";

// The browser's own speech-to-text. TypeScript has no types for it yet.
type Heard = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type Recognizer = {
  lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; abort(): void;
  onresult: ((e: Heard) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
};
type Maker = new () => Recognizer;

const OTHER_WAY = "افتح الموقع من Chrome أو Safari، أو استخدم مايك الكيبورد.";
const PROBLEMS: Record<string, string> = {
  "not-allowed": `المايك مقفول. اسمح للموقع يستخدمه من إعدادات المتصفح، أو ${OTHER_WAY}`,
  "service-not-allowed": `المتصفح ده مش بيحوّل الكلام لكتابة. ${OTHER_WAY}`,
  "audio-capture": "مش لاقيين مايك على الجهاز ده.",
  "language-not-supported": `المتصفح ده مش بيفهم العربي. ${OTHER_WAY}`,
  network: "تحويل الكلام لكتابة محتاج إنترنت. اتأكد من الاتصال وجرب تاني.",
};
const join = (a: string, b: string) => [a.trimEnd(), b.trim()].filter(Boolean).join(" ");

/** Writes what the person says after the text already in the box. `write` gets the whole new text each time. */
export function useVoice(write: (text: string) => void, problem: (text: string) => void) {
  const [on, setOn] = useState(false);
  const current = useRef<Recognizer | null>(null);
  /** Drops the microphone at once. Anything heard after this is ignored. */
  function stop() {
    const r = current.current;
    current.current = null; setOn(false);
    if (r) { r.onresult = r.onerror = r.onend = null; r.abort(); }
  }
  useEffect(() => () => { const r = current.current; current.current = null; if (r) { r.onresult = r.onerror = r.onend = null; r.abort(); } }, []);

  function start(before: string) {
    const w = window as unknown as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker };
    const Maker = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    problem("");
    if (!Maker) return problem(PROBLEMS["service-not-allowed"]!);
    const r = new Maker();
    let base = before, text = before, heard = false, ever = false;
    r.lang = "ar-EG"; r.interimResults = true;
    // Chrome on Android repeats words when it listens without a break, so there it goes sentence by sentence.
    r.continuous = !/android/i.test(navigator.userAgent);
    r.onresult = (e) => {
      heard = ever = true;
      text = join(base, Array.from(e.results, (x) => x[0]!.transcript.trim()).filter(Boolean).join(" "));
      write(text);
    };
    r.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      stop();
      // An iPhone may refuse to carry on after a pause without a new tap. What was said is already in the box.
      if (ever && e.error.includes("not-allowed")) return;
      problem(PROBLEMS[e.error] ?? "الصوت ما اشتغلش. جرب تاني أو اكتب.");
    };
    // Browsers stop by themselves after a pause. Carry on, unless nothing was said since the last start.
    r.onend = () => {
      if (!heard) return stop();
      base = text; heard = false;
      try { r.start(); } catch { stop(); }
    };
    try { r.start(); } catch { return problem("الصوت ما اشتغلش. جرب تاني أو اكتب."); }
    current.current = r; setOn(true);
  }
  return { on, start, stop };
}
