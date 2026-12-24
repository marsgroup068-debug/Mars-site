// Local stand-in for Supabase: PostgREST for data, the real edge functions, and a minimal Auth API.
import http from "node:http"; import crypto from "node:crypto"; import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { pathToFileURL } from "node:url";
const { PGRST = "http://127.0.0.1:3111", SECRET, SDK, DB, TMP, PORT = "3110" } = process.env, root = path.resolve(import.meta.dirname, "..");
const b64 = (x) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url");
export const sign = (p) => { const s = b64({ alg: "HS256", typ: "JWT" }) + "." + b64({ exp: Math.floor(Date.now() / 1000) + 36000, ...p }); return s + "." + crypto.createHmac("sha256", SECRET).update(s).digest("base64url"); };
const sql = (q, v = {}) => execFileSync("psql", [DB, "-qtA", ...Object.entries(v).flatMap(([k, x]) => ["-v", `${k}=${x}`])], { input: q, encoding: "utf8" }).trim();
const pass = new Map(JSON.parse(process.env.PASSWORDS || "[]"));   // user id -> password
const base = `http://127.0.0.1:${PORT}`; const env = { SUPABASE_URL: base, SUPABASE_SERVICE_ROLE_KEY: sign({ role: "service_role" }), SUPABASE_ANON_KEY: sign({ role: "anon" }) };
const fns = {};
async function load(name, src) { const f = path.join(TMP, name + ".ts"); fs.writeFileSync(f, src.replace(/https:\/\/esm\.sh\/@supabase\/supabase-js@[\d.]+/, pathToFileURL(SDK).href).replace("import { createClient } from", "import sdk from").replace(/(import sdk from [^\n]+)/, "$1\nconst { createClient } = sdk;")); globalThis.Deno = { env: { get: (k) => env[k] }, serve: (h) => (fns[name] = h) }; await import(pathToFileURL(f).href); }
await load("team-admin", fs.readFileSync(path.join(root, "supabase/functions/team-admin/index.ts"), "utf8"));
await load("clever-handler", fs.readFileSync(path.join(root, "supabase/functions/clever-handler/index.ts"), "utf8"));
const user = (id) => ({ id, aud: "authenticated", role: "authenticated", email: id + "@x.test", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" });
const session = (id) => ({ access_token: sign({ sub: id, role: "authenticated", aud: "authenticated", session_id: "s" }), token_type: "bearer", expires_in: 36000, expires_at: Math.floor(Date.now() / 1000) + 36000, refresh_token: "r", user: user(id) });
http.createServer(async (req, res) => {
  const body = await new Promise((r) => { const c = []; req.on("data", (x) => c.push(x)); req.on("end", () => r(Buffer.concat(c))); }), u = new URL(req.url, base);
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*, authorization", "access-control-allow-methods": "*", "access-control-expose-headers": "*" };
  const out = (s, o) => { res.writeHead(s, { "content-type": "application/json", ...cors }); res.end(o === undefined ? "" : JSON.stringify(o)); };
  try {
    if (req.method === "OPTIONS") return out(200);
    if (u.pathname.startsWith("/rest/v1")) { const hd = { ...req.headers }; for (const k of ["host", "connection", "content-length", "apikey"]) delete hd[k]; if (hd.authorization?.includes("eyJ") && hd.authorization.split(".")[1] && JSON.parse(Buffer.from(hd.authorization.split(".")[1], "base64url")).iss === "supabase") delete hd.authorization;
      const r = await fetch(PGRST + u.pathname.slice(8) + u.search, { method: req.method, headers: hd, body: body.length ? body : undefined }); const h = Object.fromEntries(r.headers); delete h["content-length"]; delete h["transfer-encoding"]; res.writeHead(r.status, { ...h, ...cors }); return res.end(Buffer.from(await r.arrayBuffer())); }
    if (u.pathname.startsWith("/functions/v1/")) { const f = fns[u.pathname.slice(14)]; if (!f) return out(404, {}); const r = await f(new Request(base + req.url, { method: req.method, headers: req.headers, body: body.length ? body : undefined })); return out(r.status, await r.json()); }
    const j = body.length ? JSON.parse(body) : {};
    if (u.pathname === "/auth/v1/user") { const p = JSON.parse(Buffer.from(req.headers.authorization.split(".")[1], "base64url")); return p.sub ? out(200, user(p.sub)) : out(401, { message: "no" }); }
    if (u.pathname === "/auth/v1/token") { const id = j.email.replace("@x.test", ""); return pass.get(id) === j.password ? out(200, session(id)) : out(400, { error_code: "invalid_credentials", msg: "Invalid login credentials" }); }
    if (u.pathname === "/auth/v1/logout") return out(204);
    if (u.pathname === "/auth/v1/admin/users" && req.method === "POST") { const id = crypto.randomUUID(); sql("insert into auth.users(id) values (:'id')", { id }); pass.set(id, j.password); return out(200, user(id)); }
    const m = u.pathname.match(/^\/auth\/v1\/admin\/users\/(.+)$/); if (m) { if (req.method === "PUT") pass.set(m[1], j.password); if (req.method === "DELETE") sql("delete from auth.users where id = :'id'", { id: m[1] }); return out(200, user(m[1])); }
    const f = path.join(root, u.pathname === "/" ? "index.html" : u.pathname); if (f.startsWith(root) && fs.existsSync(f)) { res.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "text/plain" }); return res.end(fs.readFileSync(f)); }
    out(404, {});
  } catch (e) { console.error(e); out(500, { message: String(e) }); }
}).listen(PORT, () => console.log("stub ready"));
