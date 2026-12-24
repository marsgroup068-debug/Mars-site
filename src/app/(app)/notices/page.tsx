import type { Metadata } from "next";
import Link from "next/link";
import { readNotices } from "@/actions/people";
import { Act } from "@/components/client";
import { Empty, Head, Panel } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rows } from "@/lib/db";
import { showStamp } from "@/lib/words";
export const metadata: Metadata = { title: "الإشعارات" };
export default async function Notices() {
  const u = await requireUser(), list = await rows("select * from notices where user_id = $1 order by id desc limit 100", [u.id]);
  return <><Head title="الإشعارات">{list.some((n) => !n.read_at) && <Act action={readNotices}>علّم الكل مقروء</Act>}</Head>
    {list.length ? <Panel><ul className="list">{list.map((n) => <li key={n.id} data-new={!n.read_at || undefined}><Link href={n.href}><span><b>{n.title}</b></span><time>{showStamp(n.created_at)}</time></Link></li>)}</ul></Panel> : <Empty title="مفيش إشعارات"><p>هيوصلك هنا أي مهمة جديدة أو محتوى جه دورك فيه.</p></Empty>}</>;
}
