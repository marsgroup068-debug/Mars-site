import type { Metadata } from "next";
import Link from "next/link";
import { requireClient } from "@/lib/session";
import { BRIEF_FIELDS } from "@/lib/schemas";
import { getMessages } from "@/lib/workflow";
import { Interview } from "./interview";

export const metadata: Metadata = { title: "ملف النشاط" };
export default async function Page() {
  const { project: p } = await requireClient();
  if (p.brief_completed_at) return (
    <>
      <h1>ملف نشاطك</h1><p className="sub">الملف معتمد، وعليه بنبني كل حاجة. لو فيه تعديل كلم مدير حسابك.</p>
      {p.status === "lead" && <div className="toolbar"><p>الخطوة الجاية: اختار باقتك، والخطة تتكتب فور تأكيد الدفع.</p><Link className="btn primary" href="/app/subscribe">اختار الباقة</Link></div>}
      <dl className="brief">{BRIEF_FIELDS.filter((f) => p.brief[f.key]).map((f) => <div key={f.key}><dt>{f.label}</dt><dd className="pre">{p.brief[f.key]}</dd></div>)}</dl>
    </>
  );
  return <Interview messages={(await getMessages(p.id)).map(({ role, content }) => ({ role, content }))} brief={p.brief} />;
}
