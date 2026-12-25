import { getUser } from "@/lib/auth";
import { pool, rows } from "@/lib/db";
import { today } from "@/lib/words";
/** Every table except sign-in secrets. The owner only. */
export async function GET() {
  if ((await getUser())?.role !== "owner") return new Response("Not found", { status: 404 });
  const out: Record<string, unknown[]> = {};
  for (const { t } of await rows<{ t: string }>("select table_name t from information_schema.tables where table_schema = current_schema() and table_name not in ('sessions','invites','login_fails','migrations') order by 1")) out[t] = (await pool.query(`select * from "${t}"`)).rows.map(({ password_hash, share_token, token, ...r }) => r);
  return new Response(JSON.stringify({ made_at: new Date(), ...out }, null, 1), { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="mars-backup-${today()}.json"`, "Cache-Control": "no-store" } });
}
