import { readdir, readFile } from "node:fs/promises";
import { client } from "./env.mjs";

const dir = new URL("../db/", import.meta.url);
try {
  await client.query("select pg_advisory_lock(727001)");
  await client.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  await client.query("alter table schema_migrations enable row level security");
  const { rows } = await client.query("select name from schema_migrations");
  const done = new Set(rows.map((r) => r.name));
  for (const name of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(name)) continue;
    await client.query("begin");
    await client.query(await readFile(new URL(name, dir), "utf8"));
    await client.query("insert into schema_migrations (name) values ($1)", [name]);
    await client.query("commit");
    console.log("applied", name);
  }
  console.log("database is up to date");
} finally { await client.end(); }
