import { one } from "@/lib/db";
import { getUser } from "@/lib/session";
import { can, getMember } from "@/lib/team";

/** A client's logo or photo, for that client and the team members who design or write for them. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user] = await Promise.all([params, getUser()]);
  if (!user || !/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const member = user.role === "client" ? undefined : await getMember(user.id);
  const m = await one<{ mime: string; data: Buffer }>("select m.mime, m.data from media m join projects p on p.id = m.project_id where m.id = $1 and ($2 or p.owner_id = $3)", [id, Boolean(member && can(member, "pieces")), user.id]);
  if (!m) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(m.data), { headers: { "Content-Type": m.mime, "Cache-Control": "private, max-age=86400" } });
}
