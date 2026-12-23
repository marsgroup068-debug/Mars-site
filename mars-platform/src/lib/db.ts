import pg from "pg";

// Keep DATE columns as "YYYY-MM-DD" strings so they never shift with time zones.
pg.types.setTypeParser(1082, (v) => v);

const store = globalThis as unknown as { marsPool?: pg.Pool };
export const pool = (store.marsPool ??= new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "require" ? { ca: process.env.DATABASE_CA_CERT || undefined } : undefined,
  max: 10,
}));

type Runner = { query: (text: string, values?: unknown[]) => Promise<{ rows: unknown[]; rowCount: number | null }> };

export async function rows<T>(text: string, values: unknown[] = [], on: Runner = pool): Promise<T[]> {
  return (await on.query(text, values)).rows as T[];
}
export async function one<T>(text: string, values: unknown[] = [], on: Runner = pool): Promise<T | undefined> {
  return (await rows<T>(text, values, on))[0];
}
/** Runs a write and returns how many rows it touched. */
export async function run(text: string, values: unknown[] = [], on: Runner = pool): Promise<number> {
  return (await on.query(text, values)).rowCount ?? 0;
}
export async function transaction<T>(work: (tx: pg.PoolClient) => Promise<T>): Promise<T> {
  const tx = await pool.connect();
  try {
    await tx.query("begin");
    const result = await work(tx);
    await tx.query("commit");
    return result;
  } catch (e) {
    await tx.query("rollback");
    throw e;
  } finally {
    tx.release();
  }
}
