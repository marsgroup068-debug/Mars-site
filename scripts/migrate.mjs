// Applies new files in db/ in order, each once. Safe to run on every start.
import { readdir, readFile } from "node:fs/promises";
import { client } from "./client.mjs";
const dir = new URL("../db/", import.meta.url);
try {
  await client.query("select pg_advisory_lock(727002)");
  await client.query("create table if not exists migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await client.query("select name from migrations")).rows.map((r) => r.name));
  for (const name of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(name)) continue;
    await client.query("begin");
    await client.query(await readFile(new URL(name, dir), "utf8"));
    await client.query("insert into migrations (name) values ($1)", [name]);
    await client.query("commit");
    console.log("applied", name);
  }
} finally { await client.end(); }
