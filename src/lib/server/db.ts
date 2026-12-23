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
  // Launch rehearsal (23 Dec): with no limits, a database that accepts and never answers held
  // every request (the app's daily license check, /thanks's key, Paddle's webhook) until the
  // function's own limit. Now a connection gets 5 s and a query 8 s; the routes answer 503
  // (the app keeps its token; Paddle retries the webhook) and /thanks moves on to "by email".
  if (!pool) pool = new pg.Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 5_000, query_timeout: 8_000, statement_timeout: 8_000 });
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
