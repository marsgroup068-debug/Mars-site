import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { login } from "@/actions/auth";
import { Form } from "@/components/client";
import { getUser } from "@/lib/auth";
export const metadata: Metadata = { title: "دخول" };
export default async function Login() {
  if (await getUser()) redirect("/");
  return <main className="gate"><div className="gate-box"><img className="logo" src="/mars-light.png" alt="Mars Business Solutions" width={564} height={146} /><h1>سيستم إدارة مارس</h1>
    <Form action={login} submit="ادخل"><label>اسم المستخدم<input name="username" dir="ltr" autoComplete="username" autoCapitalize="none" autoFocus required /></label>
      <label>كلمة السر<input name="password" type="password" dir="ltr" autoComplete="current-password" required /></label></Form>
    <p className="hint">نسيت كلمة السر؟ اطلب من المدير رابط دخول جديد.</p></div></main>;
}
