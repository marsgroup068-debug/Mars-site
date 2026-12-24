import type { Metadata } from "next";
import { acceptInvite } from "@/actions/auth";
import { Form } from "@/components/client";
import { inviteUser } from "@/lib/auth";
export const metadata: Metadata = { title: "حدد كلمة السر" };
export default async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, u = await inviteUser(token);
  return <main className="gate"><div className="gate-box"><img className="logo" src="/mars-light.png" alt="Mars Business Solutions" width={564} height={146} />
    {u ? <><h1>{u.fresh ? "أهلًا بيك في مارس" : "كلمة سر جديدة"}</h1><p>اسم المستخدم بتاعك <b dir="ltr">{u.username}</b>. اكتبه عندك، هتدخل بيه كل مرة.</p>
      <Form action={acceptInvite} hidden={{ token }} submit="احفظ وادخل"><input type="hidden" name="username" autoComplete="username" value={u.username} />
        <label>اسمك<input name="name" defaultValue={u.role === "owner" && u.fresh ? "" : u.name} maxLength={60} autoComplete="name" required /></label>
        <label>كلمة السر <i>(8 حروف أو أكتر)</i><input name="password" type="password" dir="ltr" minLength={8} autoComplete="new-password" required /></label>
        <label>كلمة السر تاني<input name="again" type="password" dir="ltr" minLength={8} autoComplete="new-password" required /></label></Form></>
      : <><h1>الرابط ده مش شغال</h1><p>انتهى أو اتستخدم قبل كده. لو حددت كلمة السر، ادخل عادي. لو لأ، اطلب من المدير رابط جديد.</p><a className="btn primary" href="/login">صفحة الدخول</a></>}
  </div></main>;
}
