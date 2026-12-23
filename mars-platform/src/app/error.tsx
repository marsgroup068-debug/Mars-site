"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="page"><div className="empty"><h1>حصلت مشكلة عندنا</h1><p>جرب تاني، ولو اتكررت كلم فريق مارس.</p><button className="btn primary" onClick={reset}>جرب تاني</button></div></main>;
}
