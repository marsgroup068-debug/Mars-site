"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { checkPassword, endSession, hash, hashPassword, inviteUser, startSession } from "@/lib/auth";
import { one, pool, tx } from "@/lib/db";
import { action, Fields, guard, Oops, type Result } from "@/lib/form";
import { log } from "@/lib/work";

const strong = (f: Fields) => {
  const p = f.text("password", "كلمة السر");
  if (p.length < 8) throw new Oops("كلمة السر لازم تكون 8 حروف أو أكتر.");
  if (p !== f.text("again")) throw new Oops("كلمتين السر مش زي بعض.");
  return p;
};
export async function login(fd: FormData): Promise<Result> {
  const out = await guard(async () => {
    const f = new Fields(fd), username = f.text("username", "اسم المستخدم").toLowerCase(), password = f.text("password", "كلمة السر");
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "", keys = [`${username}|${ip}`, `ip|${ip}`];
    await pool.query("delete from login_fails where at < now() - interval '15 minutes'");
    const seen = (await one<{ mine: number; ip: number }>("select count(*) filter (where who = $1) mine, count(*) filter (where who = $2) ip from login_fails", keys))!;
    if (seen.mine >= 6 || seen.ip >= 30) throw new Oops("محاولات كتير غلط. استنى ربع ساعة وجرب تاني.");
    const user = await one<{ id: number; password_hash: string | null }>("select id, password_hash from users where username = $1 and active", [username]);
    if (!(await checkPassword(password, user?.password_hash))) {
      await pool.query("insert into login_fails (who) values ($1), ($2)", keys);
      throw new Oops("اسم المستخدم أو كلمة السر غلط.");
    }
    await startSession(user!.id);
  });
  if (out.error) return out;
  redirect("/");
}
export async function logout() { await endSession(); redirect("/login"); }

export async function acceptInvite(fd: FormData): Promise<Result> {
  const out = await guard(async () => {
    const f = new Fields(fd), token = f.text("token"), user = await inviteUser(token);
    if (!user) throw new Oops("الرابط ده انتهى أو اتستخدم. اطلب واحد جديد.");
    const name = f.text("name", "اسمك", 60), password = await hashPassword(strong(f));
    await tx(async (db) => {
      const { rowCount } = await db.query("delete from invites where token_hash = $1", [hash(token)]);
      if (!rowCount) throw new Oops("الرابط ده اتستخدم. ادخل باسم المستخدم وكلمة السر.");
      await db.query("update users set name = $2, password_hash = $3 where id = $1", [user.id, name, password]);
      await db.query("delete from sessions where user_id = $1", [user.id]);
      await log(db, { id: user.id, name }, "حدد كلمة السر بتاعته");
    });
    await startSession(user.id);
  });
  if (out.error) return out;
  redirect("/");
}
export const changePassword = action(null, async (u, f) => {
  const row = await one<{ password_hash: string }>("select password_hash from users where id = $1", [u.id]);
  if (!(await checkPassword(f.text("current", "كلمة السر الحالية"), row?.password_hash))) throw new Oops("كلمة السر الحالية غلط.");
  await pool.query("update users set password_hash = $2 where id = $1", [u.id, await hashPassword(strong(f))]);
  await pool.query("delete from sessions where user_id = $1", [u.id]);
  await startSession(u.id);
  return { ok: "كلمة السر اتغيرت، وأي جهاز تاني خرج." };
});
