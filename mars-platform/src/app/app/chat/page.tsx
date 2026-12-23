import type { Metadata } from "next";
import Link from "next/link";
import { Chat } from "@/components/chat";
import { Empty } from "@/components/ui";
import { requireClient } from "@/lib/session";
import { getMessages } from "@/lib/workflow";
import { supportChat } from "../actions";

export const metadata: Metadata = { title: "مدير حسابك" };
export default async function Page() {
  const { user, project: p } = await requireClient();
  return (
    <>
      <h1>مدير حسابك</h1>
      {p.brief_completed_at ? <>
        <p className="sub">مساعد ذكاء اصطناعي عارف خطتك ومحتواك. يجاوبك، ينفذ تعديلاتك، ويوصّل للفريق أي حاجة محتاجة إنسان.</p>
        <Chat hello={`أهلا ${user.name}. اسألني عن خطتك أو محتواك، أو قولي عايز تغير إيه.`} send={supportChat} hint="ما تكتبش باسورد أو بيانات كارت هنا."
          messages={(await getMessages(p.id, "support")).map(({ role, content }) => ({ role, content }))} />
      </> : <Empty title="نتعرف على نشاطك الأول"><p>مدير حسابك محتاج يعرف نشاطك قبل ما يقدر يساعدك.</p><Link className="btn primary" href="/app/interview">كمل الجلسة</Link></Empty>}
    </>
  );
}
