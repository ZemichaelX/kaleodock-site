import { NextResponse } from "next/server";
import { LAUNCHED } from "@/lib/launch";
import { IS_PRODUCTION } from "@/lib/paddle";
import { keyForTransaction } from "@/lib/server/licenseStore";
import { checkTransaction, isTransactionId } from "@/lib/server/paddleWebhook";
import { allow, callerOf } from "@/lib/server/rateLimit";

/**
 * GET /api/license/key?txn=<Paddle transaction ID> (round 24): the license key for /thanks.
 *
 * 1. The transaction is checked with the Paddle API (this deployment's account): paid or
 *    completed, and one of our two prices. Anything else gets nothing.
 * 2. Its license is read from the database (the webhook creates it): the key is derived
 *    again and checked against the stored hash.
 *
 *   200 { status: "ready", key }     the key
 *   202 { status: "pending" }        paid, the webhook hasn't stored it yet: ask again
 *   404 { status: "unknown" }        not a purchase of Kaleo Dock here
 *   410 { status: "revoked" }        refunded or charged back
 *   429 / 503                        too many tries / not available
 *
 * /thanks polls it for about 30 seconds, then says the key is on its way by email. A
 * verified transaction is remembered in this instance for 15 minutes, so polling asks
 * Paddle once. Production answers once LAUNCHED is true; previews answer always (sandbox).
 */
export const dynamic = "force-dynamic";

const PER_CALLER = 40;
const PER_TXN = 30;
const VERIFIED_MS = 15 * 60_000;
const verified = new Map<string, number>();

function reply(status: number, body: Record<string, unknown>) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(req: Request) {
  if (IS_PRODUCTION && !LAUNCHED) return reply(404, { status: "unknown" });
  if (!allow(`key:ip:${callerOf(req)}`, PER_CALLER)) return reply(429, { status: "rate_limited" });
  const txn = new URL(req.url).searchParams.get("txn");
  if (!isTransactionId(txn)) return reply(404, { status: "unknown" });
  if (!allow(`key:txn:${txn}`, PER_TXN)) return reply(429, { status: "rate_limited" });
  try {
    const now = Date.now();
    if (!((verified.get(txn) ?? 0) > now)) {
      const check = await checkTransaction(txn);
      if (check === "not_ours") return reply(404, { status: "unknown" });
      if (check === "pending") return reply(202, { status: "pending" });
      verified.set(txn, now + VERIFIED_MS);
      if (verified.size > 2000) for (const [k, until] of verified) if (until <= now) verified.delete(k);
    }
    const out = await keyForTransaction(txn);
    if (out.status === "ready") return reply(200, out);
    return reply(out.status === "revoked" ? 410 : 202, { status: out.status });
  } catch (err) {
    console.error("[license] key lookup failed", err instanceof Error ? err.message : err);
    return reply(503, { status: "unavailable" });
  }
}
