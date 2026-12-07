import "server-only";
import pg from "pg";

/**
 * Postgres (Neon from the Vercel Marketplace). One small pool per function
 * instance, reused across requests. DATABASE_URL is the pooled connection
 * string the Neon integration adds.
 */
let pool: pg.Pool | null = null;

export function db(): pg.Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (!pool) pool = new pg.Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000 });
  return pool;
}

/** Run `fn` in one transaction on one connection. */
export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await db().connect();
  try {
    await c.query("begin");
    const out = await fn(c);
    await c.query("commit");
    return out;
  } catch (err) {
    await c.query("rollback").catch(() => {});
    throw err;
  } finally {
    c.release();
  }
}
