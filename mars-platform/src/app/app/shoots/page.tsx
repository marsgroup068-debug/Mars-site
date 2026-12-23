import type { Metadata } from "next";
import { Answer } from "@/components/answer";
import { Empty, Tag } from "@/components/ui";
import { rows } from "@/lib/db";
import { showDateTime } from "@/lib/dates";
import { requireClient } from "@/lib/session";
import type { Shoot } from "@/lib/types";
import { getItems } from "@/lib/workflow";
import { answerShoot } from "../actions";

export const metadata: Metadata = { title: "التصوير" };
export default async function Page() {
  const { project: p } = await requireClient();
  const [shoots, items] = await Promise.all([rows<Shoot>("select * from shoots where project_id = $1 order by starts_at desc", [p.id]), getItems(p.id)]);
  return (
    <>
      <h1>جلسات التصوير</h1>
      {!shoots.length && <Empty title="لسه مفيش جلسات"><p>لما تعتمد محتوى محتاج تصوير، فريق مارس هيقترح عليك ميعاد هنا.</p></Empty>}
      {shoots.map((s) => (
        <section className="shoot" key={s.id}>
          <div className="title"><h2>{showDateTime(s.starts_at)}</h2><Tag status={s.status} client /></div>
          <p><b>المكان:</b> {s.location}</p>{s.notes && <p><b>جهّز قبلها:</b> {s.notes}</p>}
          <h3>هنصور</h3><ul>{items.filter((i) => i.shoot_id === s.id).map((i) => <li key={i.id}><b>{i.title}</b>: {i.shot_list.join("، ")}</li>)}</ul>
          {s.client_note && <p className="notice"><b>طلبك:</b> {s.client_note}</p>}
          {s.status === "proposed" && <Answer action={answerShoot} id={s.id} yes="أكّد الميعاد" no="ميعاد تاني" ask="إيه المواعيد اللي تناسبك؟" />}
        </section>
      ))}
    </>
  );
}
