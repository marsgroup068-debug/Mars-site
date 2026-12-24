import { one } from "@/lib/db";
export const dynamic = "force-dynamic";
export const GET = async () => { try { await one("select 1"); return new Response("ok"); } catch { return new Response("database unavailable", { status: 503 }); } };
