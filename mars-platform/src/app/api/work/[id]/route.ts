import { one } from "@/lib/db";

/** A work sample's picture. Public: the team adds these to be seen. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const w = /^[0-9a-f-]{36}$/.test(id) ? await one<{ mime: string; data: Buffer }>("select mime, data from works where id::text = $1", [id]) : undefined;
  if (!w) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(w.data), { headers: { "Content-Type": w.mime, "Cache-Control": "public, max-age=86400" } });
}
