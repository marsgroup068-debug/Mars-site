import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { inviteMember, saveMember, setActive } from "@/actions/people";
import { Act, Form, Invite, Modal } from "@/components/client";
import { Head, Panel, Who } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rows, type Row } from "@/lib/db";
import { egp, PERMS } from "@/lib/words";
export const metadata: Metadata = { title: "الفريق" };

const MemberForm = ({ m = {} }: { m?: Row }) => <Form action={saveMember} hidden={{ id: m.id }} submit="احفظ">
  <div className="cols"><label>الاسم<input name="name" defaultValue={m.name} required maxLength={60} /></label><label>اسم المستخدم <i>(بالإنجليزي)</i><input name="username" dir="ltr" autoCapitalize="none" defaultValue={m.username} pattern="[A-Za-z0-9._\-]{3,30}" title="حروف إنجليزي وأرقام، من 3 لـ 30" required /></label></div>
  <div className="cols"><label>الوظيفة<input name="title" defaultValue={m.title} placeholder="مصمم، كاتب محتوى" /></label><label>الموبايل<input name="phone" dir="ltr" inputMode="tel" defaultValue={m.phone} /></label></div>
  {m.role !== "owner" && <><div className="cols"><label>المرتب الشهري (ج.م)<input name="base_salary" inputMode="decimal" defaultValue={m.base_salary || ""} /></label><label>بدأ الشغل<input type="date" name="joined_on" defaultValue={m.joined_on ?? ""} /></label></div>
    <fieldset><legend>الصلاحيات</legend><div className="perms">{Object.entries(PERMS).map(([k, [l, d]]) => <label key={k}><input type="checkbox" name="perms" value={k} defaultChecked={m.id ? m.perms.includes(k) : k === "all_work"} /><span>{l}<small>{d}</small></span></label>)}</div></fieldset></>}</Form>;

export default async function Team() {
  const u = await requireUser("owner"), list = await rows("select u.*, (select count(*) from tasks where assignee_id = u.id and status <> 'done') tasks, password_hash is not null ready from users u order by not active, role = 'staff', id");
  return <><Head title="الفريق"><Modal wide title="موظف جديد" label={<><Plus />موظف جديد</>} className="btn primary"><MemberForm /></Modal></Head>
    <div className="people">{list.map((m) => <Panel key={m.id} className={m.active ? "" : "off"}><header><div><h2><Who name={m.name} color={m.color} /></h2><p>{m.role === "owner" ? "المدير" : m.title || "الوظيفة مش متحددة"}</p></div>{!m.active ? <span className="tag" data-tone="grey">موقوف</span> : m.ready ? <span className="tag" data-tone="green">عنده دخول</span> : <span className="tag" data-tone="amber">لسه مادخلش</span>}</header>
      <dl className="facts-in"><div><dt>اسم المستخدم</dt><dd dir="ltr">{m.username}</dd></div>{m.role !== "owner" && <div><dt>المرتب</dt><dd>{m.base_salary ? egp(m.base_salary) : "مش متحدد"}</dd></div>}<div><dt>مهام مفتوحة</dt><dd>{m.tasks}</dd></div><div><dt>الصلاحيات</dt><dd>{m.role === "owner" ? "كل حاجة" : m.perms.map((p: keyof typeof PERMS) => PERMS[p]?.[0]).join("، ") || "شغله بس"}</dd></div></dl>
      <footer><Modal wide title={`بيانات ${m.name}`} label="تعديل" className="btn small"><MemberForm m={m} /></Modal>{m.active && <Modal title={`دخول ${m.name}`} label={m.ready ? "نسي كلمة السر" : "رابط الدخول"} className={`btn small ${m.ready ? "" : "primary"}`}><Invite action={inviteMember} id={m.id} name={m.name} phone={m.phone} /></Modal>}
        {m.id !== u.id && (m.active ? <Act action={setActive} data={{ id: m.id, on: "no" }} className="btn small quiet-danger" ask={`${m.name} هيخرج من السيستم ومش هيقدر يدخل. شغله وحساباته هتفضل محفوظة.`}>وقف الحساب</Act> : <Act action={setActive} data={{ id: m.id, on: "yes" }} className="btn small">رجّع الحساب</Act>)}</footer></Panel>)}</div></>;
}
