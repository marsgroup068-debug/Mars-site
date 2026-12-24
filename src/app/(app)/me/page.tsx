import type { Metadata } from "next";
import { changePassword } from "@/actions/auth";
import { cancelLeave, requestLeave } from "@/actions/people";
import { Act, Form, Modal } from "@/components/client";
import { Head, Options, Panel, Tag } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one, rows } from "@/lib/db";
import { advanceLeft } from "@/lib/work";
import { count, daysBetween, egp, LEAVE, LEAVE_STATUS, showDate, showMonth, today } from "@/lib/words";
export const metadata: Metadata = { title: "حسابي" };
export default async function Me() {
  const u = await requireUser(), staff = u.role === "staff";
  const [me, slips, leaves, owes] = await Promise.all([one("select base_salary from users where id = $1", [u.id]), rows("select * from payslips where user_id = $1 order by month desc limit 24", [u.id]), rows("select * from leaves where user_id = $1 order by from_on desc limit 30", [u.id]), advanceLeft(u.id)]);
  return <><Head title={u.name} sub={<>اسم المستخدم <b dir="ltr">{u.username}</b></>}><Modal title="تغيير كلمة السر" label="غيّر كلمة السر"><Form action={changePassword} submit="غيّرها"><label>كلمة السر الحالية<input type="password" name="current" dir="ltr" autoComplete="current-password" required /></label><label>الجديدة <i>(8 حروف أو أكتر)</i><input type="password" name="password" dir="ltr" autoComplete="new-password" minLength={8} required /></label><label>الجديدة تاني<input type="password" name="again" dir="ltr" autoComplete="new-password" minLength={8} required /></label></Form></Modal></Head>
    {staff && <div className="halves"><Panel title="مرتبي"><p>الأساسي <b>{me!.base_salary ? egp(me!.base_salary) : "لسه ماتسجلش"}</b>{!!owes && <>، وعليّ سلف <b>{egp(owes)}</b></>}</p>{slips.length ? <ul className="list">{slips.map((p) => <li key={p.id}><div><span><b>{showMonth(p.month)}</b><small>{egp(p.base)} أساسي{!!p.bonus && `، + ${egp(p.bonus)} مكافآت`}{!!p.deduction && `، - ${egp(p.deduction)} خصومات`}{!!p.advance && `، - ${egp(p.advance)} سلف`}</small></span><b>{egp(p.net)}</b></div></li>)}</ul> : <p className="hint">كل مرتب يتصرف هيظهر هنا بتفاصيله.</p>}</Panel>
      <Panel title="إجازاتي" action={<Modal title="طلب إجازة" label="اطلب إجازة" className="btn small primary"><Form action={requestLeave} submit="ابعت الطلب"><label>النوع<select name="kind"><Options of={LEAVE} /></select></label><div className="cols"><label>أول يوم<input type="date" name="from_on" defaultValue={today()} required /></label><label>آخر يوم<input type="date" name="to_on" /></label></div><label>السبب <i>(اختياري)</i><input name="reason" maxLength={500} /></label></Form></Modal>}>{leaves.length ? <ul className="list">{leaves.map((l) => <li key={l.id}><div><span><b>{showDate(l.from_on)}{l.to_on !== l.from_on && ` لـ ${showDate(l.to_on)}`}</b><small>{LEAVE[l.kind]}، {count(daysBetween(l.from_on, l.to_on) + 1, "يوم", "يومين", "أيام")}</small></span><Tag of={LEAVE_STATUS} k={l.status} />{l.status === "pending" && <Act action={cancelLeave} data={{ id: l.id }} className="btn small">الغيه</Act>}</div></li>)}</ul> : <p className="hint">مفيش طلبات.</p>}</Panel></div>}</>;
}
