import "server-only";

/**
 * A small in-memory rate limit for the license endpoints and the widget request form:
 * per caller address and per key, in fixed windows (one minute unless a bucket asks for
 * longer). It lives in the function instance's memory
 * only (nothing is stored), so it is per instance; Vercel reuses instances, which
 * is enough to stop a script hammering an endpoint. Keys themselves can't be
 * guessed (about 78 bits).
 */
const hits = new Map<string, { start: number; n: number; window: number }>();
const WINDOW = 60_000;

export function allow(bucket: string, limit: number, now = Date.now(), window = WINDOW): boolean {
  const h = hits.get(bucket);
  if (!h || now - h.start >= h.window) {
    hits.set(bucket, { start: now, n: 1, window });
    if (hits.size > 5000) for (const [k, v] of hits) if (now - v.start >= v.window) hits.delete(k);
    return true;
  }
  h.n += 1;
  return h.n <= limit;
}

/** The caller's address as Vercel passes it, only ever used as a bucket name here. */
export function callerOf(req: Request): string {
  return req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
