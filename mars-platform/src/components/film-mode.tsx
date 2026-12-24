"use client";
import { useRef } from "react";

/** The words to say, big enough to read from behind a camera. */
export function FilmMode({ title, parts }: { title: string; parts: { label: string; say: string; show: string }[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="btn quiet" onClick={() => dialog.current?.showModal()}>وضع التصوير</button>
      <dialog ref={dialog} className="film" aria-label={`وضع التصوير: ${title}`}>
        <header><b>{title}</b><button type="button" className="btn quiet" autoFocus onClick={() => dialog.current?.close()}>اقفل</button></header>
        <div>{parts.map((p, i) => <section key={i}><small>{p.label}</small>{p.say && <p>{p.say}</p>}<small>{p.show}</small></section>)}</div>
      </dialog>
    </>
  );
}
