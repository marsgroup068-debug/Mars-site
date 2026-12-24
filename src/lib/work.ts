import { type Db, one, pool, type Row, rows } from "./db";
import { can, type User } from "./words";

/** Which clients someone may see. Everyone sees the ones they work for. Ids come from the session, never from input. */
export const seesClient = (u: User, k = "k") => can(u, "all_work") || can(u, "clients") || can(u, "finance") ? "true"
  : `(${k}.manager_id = ${u.id} or exists (select 1 from contract_items x where x.client_id = ${k}.id and ${u.id} in (x.writer_id, x.maker_id))
     or exists (select 1 from tasks x where x.client_id = ${k}.id and x.assignee_id = ${u.id}) or exists (select 1 from shoots x where x.client_id = ${k}.id and ${u.id} = any(x.crew)))`;
export const seesTask = (u: User, t = "t") => can(u, "all_work") ? "true" : `(${t}.assignee_id = ${u.id} or ${t}.created_by = ${u.id})`;
export const seesContent = (u: User, c = "c", k = "k") => can(u, "all_work") ? "true" : `(${u.id} in (${c}.writer_id, ${c}.maker_id) or ${k}.manager_id = ${u.id})`;
export const seesShoot = (u: User, s = "s", k = "k") => can(u, "all_work") ? "true" : `(${u.id} = any(${s}.crew) or ${k}.manager_id = ${u.id})`;
/** Who has to act on a piece now. Null in review: that is for whoever may approve. */
export const TURN = `case when c.stage in ('idea','script') then c.writer_id when c.stage in ('shoot','make') then c.maker_id
  when c.stage in ('client','ready') then coalesce(k.manager_id, c.maker_id) end`;

export const team = () => rows<{ id: number; name: string; color: number; role: string; active: boolean }>("select id, name, color, role, active from users where active order by role = 'staff', id");
export const clientList = (u: User) => rows<{ id: number; name: string }>(`select id, name from clients k where status <> 'ended' and ${seesClient(u)} order by name`);

export const log = (db: Db, who: { id?: number; name: string }, what: string, href = "", money = false) =>
  db.query("insert into activity (user_id, author, what, href, money) values ($1, $2, $3, $4, $5)", [who.id ?? null, who.name, what, href, money]);
export async function notify(db: Db, to: (number | null | undefined)[], title: string, href: string, from?: number) {
  const ids = [...new Set(to)].filter((id) => id && id !== from);
  if (ids.length) await db.query("insert into notices (user_id, title, href) select id, $2, $3 from users where id = any($1) and active", [ids, title, href]);
}
export const approvers = async (db: Db = pool) => (await rows<{ id: number }>("select id from users where active and (role = 'owner' or 'approve' = any(perms))", [], db)).map((r) => r.id);
export const comments = (about: string, id: number) => rows("select m.*, u.color from comments m left join users u on u.id = m.user_id where about = $1 and ref_id = $2 order by m.id", [about, id]);

/** Money still owed on each invoice, worked out from the payments themselves. */
export const INVOICES = `select i.*, k.name client, k.phone, coalesce(p.paid, 0) paid, i.total - coalesce(p.paid, 0) rest,
  case when i.void_at is not null then 'void' when coalesce(p.paid, 0) >= i.total then 'paid' when i.due_on < (now() at time zone 'Africa/Cairo')::date then 'late' when p.paid > 0 then 'part' else 'open' end state
  from invoices i join clients k on k.id = i.client_id left join lateral (select sum(amount) paid from entries where invoice_id = i.id and void_at is null) p on true`;
export const accounts = () => rows<{ id: number; name: string; opening: number; active: boolean; balance: number }>(
  `select a.*, a.opening + coalesce((select sum(case when e.kind = 'in' or e.to_account_id = a.id then e.amount else -e.amount end)
     from entries e where e.void_at is null and a.id in (e.account_id, e.to_account_id)), 0) balance from accounts a order by a.id`);
export const advanceLeft = async (userId: number, db: Db = pool) => (await one<{ n: number }>(
  "select coalesce((select sum(amount) from advances where user_id = $1), 0) - coalesce((select sum(advance) from payslips where user_id = $1), 0) n", [userId], db))!.n;
export type { Row };
