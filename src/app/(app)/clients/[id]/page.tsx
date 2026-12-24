import { MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { removeContractItem, renewLink, saveContractItem } from "@/actions/clients";
import { planMonth } from "@/actions/work";
import { Act, Form, Modal, ShareLink } from "@/components/client";
import { ClientForm, ContentForm, ShootForm, TaskForm } from "@/components/forms";
import { Due, Empty, Head, LineKey, MonthLine, MonthNav, Panel, People, Stat, Tabs, Tag, Who } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one, rows, type Row } from "@/lib/db";
import { INVOICES, seesClient, seesContent, seesTask, team } from "@/lib/work";
import { can, CLIENT, egp, FORMAT, INVOICE, ltr, MAKES, monthEnd, monthOf, num, pickMonth, showDate, showMonth, SHOOT, STAGE, TASK, today, whatsapp } from "@/lib/words";
export const metadata: Metadata = { title: "عميل" };

const ItemForm = ({ id, x = {}, services, people, manager }: { id: number; x?: Row; services: Row[]; people: { id: number; name: string }[]; manager?: number }) => <Form action={saveContractItem} hidden={{ client_id: id, service_id: x.service_id }} submit={x.id ? "احفظ" : "ضيف للعقد"}>
  {x.id ? <p><b>{x.name}</b></p> : <label>الخدمة<select name="service_id" required><option value="">اختار</option>{services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
  <label>العدد كل شهر<input name="qty" type="number" min={1} max={100} defaultValue={x.qty ?? 1} required /></label>
  <div className="cols"><label>الكتابة على<select name="writer_id" defaultValue={x.id ? x.writer_id ?? "" : manager ?? ""}><People team={people} /></select></label><label>التنفيذ على<select name="maker_id" defaultValue={x.id ? x.maker_id ?? "" : manager ?? ""}><People team={people} /></select></label></div>
  <p className="hint">الكتابة: الأفكار والسكريبت والكابشن. التنفيذ: التصوير والمونتاج والتصميم، أو المهمة نفسها لو الخدمة مش محتوى.</p>
  <label>ملاحظات<input name="notes" maxLength={500} defaultValue={x.notes} /></label></Form>;

export default async function Client({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const u = await requireUser(), id = Number((await params).id) || 0, s = await searchParams, month = pickMonth(s.month), money = can(u, "finance"), edit = can(u, "clients");
  const k = await one(`select k.*, m.name manager, m.color from clients k left join users m on m.id = k.manager_id where k.id = $1 and ${seesClient(u)}`, [id]);
  if (!k) notFound();
  const tab = ["contract", "content", "tasks", ...(money ? ["money"] : [])].includes(s.tab) ? s.tab : "about", people = await team(), me = [{ id, name: k.name }];
  const contract = await rows(`select x.*, s.name, s.unit, s.makes, s.price, w.name writer, w.color wc, m.name maker, m.color mc, case s.makes when 'shoot' then (select count(*) from shoots where contract_id = x.id and month = $2 and status = 'done') when 'task' then (select count(*) from tasks where contract_id = x.id and month = $2 and status = 'done') else (select count(*) from content where contract_id = x.id and month = $2 and stage = 'published') end done
    from contract_items x join services s on s.id = x.service_id left join users w on w.id = x.writer_id left join users m on m.id = x.maker_id where client_id = $1 order by x.id`, [id, monthOf(today())]);
  let body;
  if (tab === "contract") {
    const services = await rows("select id, name from services where active and id <> all($1) order by id", [contract.map((x) => x.service_id)]), worth = contract.reduce((n, x) => n + x.qty * x.price, 0);
    body = <><Panel title="الخدمات والمسؤوليات كل شهر" action={edit && <Modal title="خدمة في العقد" label="ضيف خدمة" className="btn small primary"><ItemForm id={id} services={services} people={people} manager={k.manager_id} /></Modal>}>
        {contract.length ? <div className="table flat"><table><thead><tr><th>الخدمة</th><th>العدد</th><th>الكتابة</th><th>التنفيذ</th><th>خلص الشهر ده</th>{edit && <th><span className="sr">تعديل</span></th>}</tr></thead><tbody>{contract.map((x) => <tr key={x.id}><td><b>{x.name}</b>{x.notes && <small>{x.notes}</small>}</td><td data-l="العدد">{num(x.qty)} {x.unit}</td><td data-l="الكتابة">{["task", "shoot"].includes(x.makes) ? "-" : <Who name={x.writer} color={x.wc} />}</td><td data-l="التنفيذ"><Who name={x.maker} color={x.mc} /></td><td data-l="خلص">{num(x.done)} من {num(x.qty)}</td>
          {edit && <td className="acts"><Modal title="تعديل الخدمة" label="تعديل" className="btn small"><ItemForm id={id} x={x} services={[]} people={people} /></Modal><Act action={removeContractItem} data={{ id: x.id }} className="btn small quiet-danger" ask={`هتتشال «${x.name}» من العقد. الشغل اللي اتعمل منها هيفضل موجود.`}>شيلها</Act></td>}</tr>)}</tbody></table></div>
          : <Empty title="العقد لسه فاضي"><p>ضيف كل خدمة بعددها ومين مسؤول عنها. السيستم بيستخدمها عشان يجهز شغل كل شهر لوحده.</p></Empty>}
        {money && !!worth && <p className="hint">قيمة الخدمات بأسعارك المرجعية {egp(worth)}، والاشتراك الفعلي {egp(k.monthly_fee)}.</p>}</Panel>
      {edit && !!contract.length && k.status === "active" && <div className="turn"><p>لما العقد يبقى مظبوط، جهز شغل {showMonth(monthOf(today()))}. اللي اتعمل قبل كده مش هيتكرر.</p><Act action={planMonth} data={{ month: today().slice(0, 7), client_id: id }} className="btn primary">جهز شغل الشهر</Act></div>}</>;
  } else if (tab === "content") {
    const [list, shoots] = await Promise.all([rows(`select c.* from content c join clients k on k.id = c.client_id where client_id = $1 and month = $2 and ${seesContent(u)} order by publish_on nulls last, c.id`, [id, month]), rows("select * from shoots where client_id = $1 and (month = $2 or on_date between $2 and $3) order by on_date nulls first", [id, month, monthEnd(month)])]);
    body = <><div className="filters"><MonthNav month={month} base={`/clients/${id}?tab=content`} /><Modal wide title="محتوى جديد" label="محتوى جديد"><ContentForm team={people} clients={me} c={{ client_id: id, publish_on: month > today() ? month : today() }} /></Modal><Modal title="تصوير جديد" label="تصوير جديد"><ShootForm team={people} clients={me} s={{ client_id: id }} /></Modal></div>
      <Panel title="المحتوى">{list.length ? <><MonthLine items={list as never} /><LineKey /><ul className="list">{list.map((c) => <li key={c.id}><Link href={`/content/${c.id}`}><span><b>{c.title}</b><small>{FORMAT[c.format]}</small></span><Tag of={STAGE} k={c.stage} /><Due on={c.publish_on} done={c.stage === "published"} /></Link></li>)}</ul></> : <Empty title={`مفيش محتوى في ${showMonth(month)}`} />}</Panel>
      {!!shoots.length && <Panel title="التصوير"><ul className="list">{shoots.map((x) => <li key={x.id}><Link href={x.status === "planned" ? "/shoots" : "/shoots?tab=old"}><span><b>{x.title}</b><small>{x.location}</small></span><Tag of={SHOOT} k={x.status} />{x.on_date ? <Due on={x.on_date} done={x.status !== "planned"} /> : <small>محتاج ميعاد</small>}</Link></li>)}</ul></Panel>}</>;
  } else if (tab === "tasks") {
    const list = await rows(`select t.*, a.name assignee, a.color from tasks t left join users a on a.id = t.assignee_id where client_id = $1 and ${seesTask(u)} order by t.status = 'done', due_on nulls last, t.id desc limit 100`, [id]);
    body = <Panel title="المهام" action={<Modal title="مهمة جديدة" label="مهمة جديدة" className="btn small primary"><TaskForm team={people} clients={me} me={u.id} t={{ client_id: id }} /></Modal>}>{list.length ? <ul className="list">{list.map((t) => <li key={t.id}><Link href={`/tasks/${t.id}`}><span><b>{t.title}</b><small><Who name={t.assignee} color={t.color} /></small></span><Tag of={TASK} k={t.status} /><Due on={t.due_on} done={t.status === "done"} /></Link></li>)}</ul> : <Empty title="مفيش مهام للعميل ده" />}</Panel>;
  } else if (tab === "money") {
    const [inv, sum] = await Promise.all([rows(`select * from (${INVOICES}) x where client_id = $1 order by id desc`, [id]), one("select coalesce(sum(e.amount) filter (where e.kind = 'in' and c.counts_as = 'profit'), 0) got, coalesce(sum(e.amount) filter (where e.kind = 'out' and c.counts_as = 'profit'), 0) spent, coalesce(sum(case when e.kind = 'in' then e.amount else -e.amount end) filter (where c.counts_as = 'ads'), 0) ads from entries e join categories c on c.id = e.category_id where e.client_id = $1 and e.void_at is null", [id])]);
    body = <><div className="stats"><Stat label="دفع لحد دلوقتي" value={egp(sum!.got)} /><Stat label="صرفنا عليه" value={egp(sum!.spent)} /><Stat label="عليه دلوقتي" value={egp(inv.filter((i) => i.state !== "void").reduce((n, i) => n + i.rest, 0))} /><Stat label="ميزانية إعلاناته عندنا" value={egp(sum!.ads)} tone={sum!.ads < 0 ? "red" : undefined} /></div>
      <Panel title="الفواتير" action={<Link href="/invoices">كل الفواتير</Link>}>{inv.length ? <ul className="list">{inv.map((i) => <li key={i.id}><Link href={`/invoices/${i.id}`}><span><b>فاتورة {ltr(i.number)}</b><small>{showDate(i.issue_on)}</small></span><b>{egp(i.total)}</b><Tag of={INVOICE} k={i.state} /></Link></li>)}</ul> : <Empty title="مفيش فواتير للعميل ده" />}</Panel></>;
  } else {
    body = <div className="split"><div><Panel title="عن العميل">{k.about ? <p className="pre">{k.about}</p> : <p className="hint">لسه مفيش حاجة مكتوبة. اكتب الجمهور وأسلوب الكلام والممنوعات، عشان الفريق كله يرجع لها.</p>}</Panel>
        {edit && k.status !== "ended" && <Panel title="صفحة العميل"><p className="hint">رابط خاص بـ {k.name}: يشوف محتوى الشهر، ويوافق أو يطلب تعديل على اللي وصل لمرحلة «عند العميل». من غير حساب.</p><ShareLink path={`/c/${k.share_token}`} phone={k.phone} text="أهلًا، ده رابط متابعة شغلك مع مارس:" /><Act action={renewLink} data={{ id }} className="btn small" ask="الرابط الحالي هيقف فورًا، وهتحتاج تبعت للعميل الجديد.">غيّر الرابط</Act></Panel>}</div>
      <Panel className="facts"><dl><div><dt>المسؤول</dt><dd><Who name={k.manager} color={k.color} /></dd></div>{k.contact && <div><dt>بنتواصل مع</dt><dd>{k.contact}</dd></div>}{k.phone && <div><dt>الموبايل</dt><dd><a href={`tel:${k.phone}`} dir="ltr">{k.phone}</a></dd></div>}
        {money && <div><dt>الاشتراك</dt><dd>{egp(k.monthly_fee)}، يوم {k.billing_day}</dd></div>}<div><dt>العقد</dt><dd>{k.starts_on ? `من ${showDate(k.starts_on)}` : "-"}{k.ends_on && ` لـ ${showDate(k.ends_on)}`}</dd></div>
        {k.links.map((l: { label: string; url: string }) => <div key={l.url + l.label}><dt>{l.label}</dt><dd><a href={l.url} target="_blank" rel="noreferrer">افتح</a></dd></div>)}</dl></Panel></div>;
  }
  return <><Head back={["/clients", "العملاء"]} title={k.name} sub={<><Tag of={CLIENT} k={k.status} /> {k.industry}</>}>{k.phone && <a className="btn" href={whatsapp(k.phone)} target="_blank" rel="noreferrer"><MessageCircle />واتساب</a>}{edit && <Modal wide title="بيانات العميل" label="تعديل"><ClientForm c={k} team={people} u={u} /></Modal>}</Head>
    <Tabs at={tab} base={`/clients/${id}`} tabs={[["about", "الملف"], ["contract", "العقد والمسؤوليات", contract.length], ["content", "المحتوى والتصوير"], ["tasks", "المهام"], ...(money ? [["money", "الفلوس"] as [string, string]] : [])]} />{body}</>;
}
