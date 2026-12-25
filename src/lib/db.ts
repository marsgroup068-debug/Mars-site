import pg from "pg";
// Dates stay "YYYY-MM-DD" text and money becomes a number. Totals are added up in SQL, not here.
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1700, Number);
pg.types.setTypeParser(20, Number);
const g = globalThis as unknown as { pool?: pg.Pool };
export const pool = (g.pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 6, connectionTimeoutMillis: 8000, keepAlive: true }));
// The database may drop an idle connection. The pool replaces it, so this must not stop the app.
if (!pool.listenerCount("error")) pool.on("error", (e) => console.error("idle database connection dropped:", e.message));

export type Row = Record<string, any>;
export type Db = { query: (sql: string, args?: any[]) => Promise<{ rows: Row[]; rowCount: number | null }> };
export const rows = async <T = Row>(sql: string, args: any[] = [], db: Db = pool): Promise<T[]> => (await db.query(sql, args)).rows as T[];
export const one = async <T = Row>(sql: string, args: any[] = [], db: Db = pool): Promise<T | undefined> => (await db.query(sql, args)).rows[0] as T | undefined;
export async function tx<T>(fn: (db: Db) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try { await c.query("begin"); const out = await fn(c); await c.query("commit"); return out; }
  catch (e) { await c.query("rollback").catch(() => {}); throw e; }
  finally { c.release(); }
}
