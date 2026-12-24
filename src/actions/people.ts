"use server";
import { makeInvite, requireUser } from "@/lib/auth";
import { one, pool, rows, tx } from "@/lib/db";
import { action, Oops, type Result } from "@/lib/form";
import { log, notify, seesClient, seesContent, seesTask } from "@/lib/work";
import { can, LEAVE, PERMS } from "@/lib/words";

export const saveMember = action("owner", async (u, f) => {
  const id = f.idOr("id"), name = f.text("name", "الاسم", 60), username = f.text("username", "اسم المستخدم").toLowerCase();
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw new Oops("اسم المستخدم بالإنجليزي، من 3 لـ 30 حرف، من غير مسافات.");
  const vals = [name, username, f.text("title"), f.text("phone"), f.num("base_salary"), f.dateOr("joined_on")];
  if (await one("select 1 from users where username = $1 and id is distinct from $2", [username, id])) throw new Oops("اسم المستخدم ده موجود.");
  await tx(async (db) => {
    const row = await one<{ id: number }>(id ? "update users set name=$1, username=$2, title=$3, phone=$4, base_salary=$5, joined_on=$6 where id=$7 returning id"
      : "insert into users (name, username, title, phone, base_salary, joined_on, color) values ($1,$2,$3,$4,$5,$6,(select count(*) % 6 from users)) returning id", id ? [...vals, id] : vals, db);
    await db.query("update users set perms = $2 where id = $1 and role = 'staff'", [row!.id, f.picks("perms", PERMS)]);
    await log(db, u, `${id ? "عدّل بيانات" : "ضاف"} ${name}`, "/team", true);
  });
  return { ok: "اتحفظ" };
});
export const inviteMember = action("owner", async (u, f) => {
  const m = await one("select * from users where id = $1 and active", [f.idOr("id")]);
  if (!m) throw new Oops("الموظف ده موقوف.");
  const link = await makeInvite(m.id);
  await log(pool, u, `عمل رابط دخول لـ ${m.name}`, "/team", true);
  return { ok: link };
});
export const setActive = action("owner", async (u, f) => {
  const id = f.id("id", "الموظف"), on = f.text("on") === "yes";
  if (id === u.id) throw new Oops("مينفعش توقف حسابك.");
  await tx(async (db) => {
    const m = await one("update users set active = $2 where id = $1 returning name", [id, on], db);
    if (!on) { await db.query("delete from sessions where user_id = $1", [id]); await db.query("delete from invites where user_id = $1", [id]); }
    await log(db, u, `${on ? "رجّع" : "وقف"} حساب ${m?.name}`, "/team", true);
  });
  return { ok: on ? "الحساب رجع يشتغل" : "الحساب وقف وخرج من كل الأجهزة" };
});
export const requestLeave = action(null, async (u, f) => {
  const from = f.date("from_on", "أول يوم"), to = f.dateOr("to_on") ?? from;
  if (to < from) throw new Oops("آخر يوم قبل أول يوم.");
  if (await one("select 1 from leaves where user_id = $1 and status <> 'rejected' and from_on <= $3 and to_on >= $2", [u.id, from, to])) throw new Oops("عندك إجازة في الأيام دي قبل كده.");
  await tx(async (db) => {
    await db.query("insert into leaves (user_id, from_on, to_on, kind, reason) values ($1,$2,$3,$4,$5)", [u.id, from, to, f.pick("kind", LEAVE, "نوع الإجازة"), f.text("reason", "", 500)]);
    await notify(db, (await rows<{ id: number }>("select id from users where active and (role = 'owner' or 'hr' = any(perms))", [], db)).map((r) => r.id), `${u.name} طلب إجازة`, "/payroll?tab=leaves", u.id);
  });
  return { ok: "الطلب اتبعت" };
});
export const cancelLeave = action(null, async (u, f) => { await pool.query("delete from leaves where id = $1 and user_id = $2 and status = 'pending'", [f.idOr("id"), u.id]); return { ok: "الطلب اتلغى" }; });
export const saveCompany = action("owner", async (_u, f) => {
  await pool.query("update company set name=$1, phone=$2, address=$3, tax_no=$4, pay_to=$5, invoice_note=$6, due_days=$7",
    [f.text("name", "اسم الشركة"), f.text("phone"), f.text("address", "", 300), f.text("tax_no"), f.text("pay_to", "", 1000), f.text("invoice_note", "", 1000), f.int("due_days", "مدة الدفع", 0, 90)]);
  return { ok: "اتحفظ" };
});
export const readNotices = action(null, async (u) => { await pool.query("update notices set read_at = now() where user_id = $1 and read_at is null", [u.id]); });

export async function search(q: string): Promise<{ title: string; sub: string; href: string }[]> {
  const u = await requireUser(), s = String(q).trim().slice(0, 60);
  if (s.length < 2) return [];
  const like = `%${s.replace(/[\\%_]/g, "\\$&")}%`;
  return (await Promise.all([
    rows(`select name title, 'عميل' sub, '/clients/' || id href from clients k where (name ilike $1 or contact ilike $1 or phone ilike $1) and ${seesClient(u)} limit 5`, [like]),
    rows(`select t.title, 'مهمة' sub, '/tasks/' || t.id href from tasks t where t.title ilike $1 and ${seesTask(u)} order by t.id desc limit 6`, [like]),
    rows(`select c.title, 'محتوى - ' || k.name sub, '/content/' || c.id href from content c join clients k on k.id = c.client_id where (c.title ilike $1 or c.caption ilike $1) and ${seesContent(u)} order by c.id desc limit 6`, [like]),
    can(u, "sales") ? rows("select name title, 'عميل محتمل' sub, '/sales/' || id href from leads where name ilike $1 or business ilike $1 or phone ilike $1 limit 5", [like]) : [],
    can(u, "finance") ? rows("select 'فاتورة ' || chr(8294) || number || chr(8297) title, k.name sub, '/invoices/' || i.id href from invoices i join clients k on k.id = i.client_id where number ilike $1 or k.name ilike $1 order by i.id desc limit 5", [like]) : [],
  ])).flat() as { title: string; sub: string; href: string }[];
}
export type { Result };
