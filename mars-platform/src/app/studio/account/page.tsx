import type { Metadata } from "next";
import { ChangePassword } from "@/components/auth-forms";
import { requireTeam } from "@/lib/session";
import { JOBS } from "@/lib/team";

export const metadata: Metadata = { title: "حسابي" };
export default async function Page() {
  const me = await requireTeam();
  return <><h1>حسابي</h1><p className="sub">{me.name}، <bdi>{me.email}</bdi>{me.jobs.length > 0 && `، ${me.jobs.map((j) => JOBS[j].name).join(" و")}`}</p>
    <h2>كلمة المرور</h2><p className="sub">لو معاك كلمة مرور مؤقتة، غيّرها من هنا.</p><ChangePassword /></>;
}
