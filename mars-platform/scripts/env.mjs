import pg from "pg";
for (const f of [".env.local", ".env"]) { try { process.loadEnvFile(f); } catch { /* file is optional */ } }
if (!process.env.DATABASE_URL) { console.error("DATABASE_URL is not set"); process.exit(1); }
export const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "require" ? { ca: process.env.DATABASE_CA_CERT || undefined } : undefined,
});
await client.connect();
