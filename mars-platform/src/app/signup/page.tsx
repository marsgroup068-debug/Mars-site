import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignUp } from "@/components/auth-forms";
import { Brand } from "@/components/ui";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "حساب جديد" };
export default async function Page() {
  if (await getUser()) redirect("/app");
  return (
    <div className="dark gate">
      <div className="planet" aria-hidden />
      <main>
        <Brand />
        <h1>نبدأ بحسابك</h1>
        <SignUp />
        <p>عندك حساب؟ <Link href="/login">سجل دخول</Link></p>
      </main>
    </div>
  );
}
