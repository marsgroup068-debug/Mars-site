import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignIn } from "@/components/auth-forms";
import { Brand } from "@/components/ui";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "دخول" };
export default async function Page() {
  if (await getUser()) redirect("/app");
  return (
    <div className="dark gate">
      <div className="planet" aria-hidden />
      <main>
        <Brand />
        <h1>أهلا برجوعك</h1>
        <SignIn />
        <p>لسه معندكش حساب؟ <Link href="/signup">اعمل حساب</Link></p>
        <p className="hint">نسيت كلمة المرور؟ كلم فريق مارس وهيبعتلك واحدة مؤقتة.</p>
      </main>
    </div>
  );
}
