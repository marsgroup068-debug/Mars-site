"use client";
export default function Failed({ reset }: { reset: () => void }) {
  return <main className="gate"><div className="gate-box"><span className="mark" /><h1>الصفحة دي ماحملتش</h1><p>شغلك محفوظ. جرب تاني، ولو فضلت كده حدّث الصفحة.</p>
    <button className="btn primary" onClick={() => { reset(); location.reload(); }}>جرب تاني</button><a href="/">ارجع للرئيسية</a></div></main>;
}
