import "server-only";

/**
 * A small in-memory rate limit for the license endpoints: per caller address and
 * per key, in fixed one-minute windows. It lives in the function instance's memory
 * only (nothing is stored), so it is per instance; Vercel reuses instances, which
 * is enough to stop a script hammering an endpoint. Keys themselves can't be
 * guessed (about 78 bits).
 */
const hits = new Map<string, { start: number; n: number }>();
const WINDOW = 60_000;

export function allow(bucket: string, limit: number, now = Date.now()): boolean {
  const h = hits.get(bucket);
  if (!h || now - h.start >= WINDOW) {
    hits.set(bucket, { start: now, n: 1 });
    if (hits.size > 5000) for (const [k, v] of hits) if (now - v.start >= WINDOW) hits.delete(k);
    return true;
  }
  h.n += 1;
  return h.n <= limit;
}

/** The caller's address as Vercel passes it, only ever used as a bucket name here. */
export function callerOf(req: Request): string {
  return req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
