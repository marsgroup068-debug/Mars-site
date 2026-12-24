import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { saveService } from "@/actions/clients";
import { Form, Modal } from "@/components/client";
import { Head, Options } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rows, type Row } from "@/lib/db";
import { egp, MAKES, num } from "@/lib/words";
export const metadata: Metadata = { title: "الخدمات" };
const ServiceForm = ({ s = {} }: { s?: Row }) => <Form action={saveService} hidden={{ id: s.id }} submit="احفظ"><label>اسم الخدمة<input name="name" defaultValue={s.name} required autoFocus /></label><div className="cols"><label>بتتعد بإيه<input name="unit" defaultValue={s.unit} placeholder="ريل، تصميم، شهر" /></label><label>السعر المرجعي<input name="price" inputMode="decimal" defaultValue={s.price || ""} /></label></div>
  <label>لما يتجهز شغل الشهر بتطلع<select name="makes" defaultValue={s.makes ?? "task"}><Options of={MAKES} /></select></label><label className="check"><input type="checkbox" name="active" defaultChecked={s.active ?? true} />بنقدمها دلوقتي</label></Form>;
export default async function Services() {
  await requireUser("owner");
  const list = await rows("select s.*, (select count(*) from contract_items x join clients k on k.id = x.client_id where service_id = s.id and k.status = 'active') clients from services s order by not active, id");
  return <><Head title="الخدمات" sub="دي اللي بتختار منها في عقد كل عميل"><Modal title="خدمة جديدة" label={<><Plus />خدمة جديدة</>} className="btn primary"><ServiceForm /></Modal></Head>
    <div className="table"><table><thead><tr><th>الخدمة</th><th>السعر المرجعي</th><th>بتطلع في الشهر</th><th>عملاء</th><th><span className="sr">تعديل</span></th></tr></thead><tbody>{list.map((s) => <tr key={s.id} data-off={!s.active || undefined}><td><b>{s.name}</b>{!s.active && <small>متوقفة</small>}</td><td data-l="السعر" className="n">{s.price ? `${egp(s.price)}${s.unit && ` / ${s.unit}`}` : "مش متحدد"}</td><td data-l="بتطلع">{MAKES[s.makes]}</td><td data-l="عملاء" className="n">{num(s.clients)}</td><td><Modal title="تعديل الخدمة" label="تعديل" className="btn small"><ServiceForm s={s} /></Modal></td></tr>)}</tbody></table></div></>;
}
