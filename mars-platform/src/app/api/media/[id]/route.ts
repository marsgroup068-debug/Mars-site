import { one } from "@/lib/db";
import { getUser } from "@/lib/session";

/** A client's logo or photo, for that client and the team only. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user] = await Promise.all([params, getUser()]);
  if (!user || !/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const m = await one<{ mime: string; data: Buffer }>("select m.mime, m.data from media m join projects p on p.id = m.project_id where m.id = $1 and ($2 or p.owner_id = $3)", [id, user.role === "admin", user.id]);
  if (!m) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(m.data), { headers: { "Content-Type": m.mime, "Cache-Control": "private, max-age=86400" } });
}
