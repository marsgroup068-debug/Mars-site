import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { type Db, one, pool } from "./db";
import { can, type Perm, type User } from "./words";

const COOKIE = "mars_session", DAYS = 30;
export const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const derive = (password: string, salt: string) => new Promise<Buffer>((ok, no) => scrypt(password.normalize("NFKC"), salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 << 20 }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(password, salt)).toString("hex")}`;
}
/** Does the same work when there is no such account, so timing doesn't reveal which usernames exist. */
export async function checkPassword(password: string, stored?: string | null) {
  const [salt, key] = (stored ?? `${"0".repeat(32)}:${"0".repeat(128)}`).split(":");
  return timingSafeEqual(await derive(password, salt), Buffer.from(key, "hex")) && !!stored;
}

export async function startSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  await pool.query("delete from sessions where expires_at < now()");
  await pool.query("insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))", [hash(token), userId, DAYS]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DAYS * 86400 });
}
export async function endSession() {
  const jar = await cookies(), token = jar.get(COOKIE)?.value;
  if (token) await pool.query("delete from sessions where token_hash = $1", [hash(token)]);
  jar.delete(COOKIE);
}
export const getUser = cache(async (): Promise<User | undefined> => {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? one<User>("select u.id, u.name, u.username, u.role, u.title, u.perms, u.color from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now() and u.active", [hash(token)]) : undefined;
});
export async function requireUser(perm?: Perm | "owner"): Promise<User> {
  const u = await getUser();
  if (!u) redirect("/login");
  if (perm === "owner" ? u.role !== "owner" : perm && !can(u, perm)) notFound();
  return u;
}
/** One-time link where someone sets their own password. An older link for the same person stops working. */
export async function makeInvite(userId: number, db: Db = pool) {
  const token = randomBytes(24).toString("base64url");
  await db.query("delete from invites where user_id = $1", [userId]);
  await db.query("insert into invites (token_hash, user_id, expires_at) values ($1, $2, now() + interval '7 days')", [hash(token), userId]);
  return `/invite/${token}`;
}
export const inviteUser = (token: string) => one<{ id: number; name: string; username: string; role: string; fresh: boolean }>(
  "select u.id, u.name, u.username, u.role, u.password_hash is null as fresh from invites i join users u on u.id = i.user_id where i.token_hash = $1 and i.expires_at > now() and u.active", [hash(token)]);
