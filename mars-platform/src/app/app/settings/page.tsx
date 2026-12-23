import type { Metadata } from "next";
import { ChangePassword } from "@/components/auth-forms";
import { requireClient } from "@/lib/session";

export const metadata: Metadata = { title: "الإعدادات" };
export default async function Page() {
  const { user } = await requireClient();
  return <><h1>الإعدادات</h1><p className="sub">{user.name}، <bdi>{user.email}</bdi></p><h2>كلمة المرور</h2><ChangePassword /></>;
}
