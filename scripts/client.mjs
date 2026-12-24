import pg from "pg";
if (!process.env.DATABASE_URL) { console.error("DATABASE_URL is not set"); process.exit(1); }
export const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
