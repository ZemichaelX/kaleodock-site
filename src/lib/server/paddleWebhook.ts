import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { IS_PRODUCTION, paddle, priceKindOf } from "@/lib/paddle";
import type { Adjustment } from "./licenseStore";

/**
 * Paddle Billing webhook signatures: the Paddle-Signature header is
 * "ts=<unix seconds>;h1=<hex HMAC-SHA256 of `${ts}:${raw body}`>" (more than one h1
 * while a secret is being rotated). Anything unsigned, signed with another secret,
 * or older than five minutes is rejected.
 */
export const SIGNATURE_TOLERANCE_S = 300;

export function verifyPaddleSignature(raw: string, header: string | null, secret: string, now = Date.now()): boolean {
  if (!header || !secret) return false;
  const parts = header.split(";").map((p) => p.trim().split("="));
  const ts = parts.find(([k]) => k === "ts")?.[1];
  const sigs = parts.filter(([k]) => k === "h1").map(([, v]) => v);
  if (!ts || !/^\d+$/.test(ts) || !sigs.length) return false;
  if (Math.abs(now / 1000 - Number(ts)) > SIGNATURE_TOLERANCE_S) return false;
  const expected = createHmac("sha256", secret).update(`${ts}:${raw}`).digest();
  return sigs.some((h) => {
    if (!/^[0-9a-f]{64}$/i.test(h)) return false;
    const got = Buffer.from(h, "hex");
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}

/**
 * The customer's email, from the Paddle API (transaction webhooks carry only the
 * customer ID). Needs PADDLE_API_KEY with read access to customers.
 */
export async function customerEmail(customerId: string): Promise<string | null> {
  const key = process.env.PADDLE_API_KEY;
  if (!key) throw new Error("PADDLE_API_KEY is not set");
  // Local tests point this at a mock (never in production).
  const base = (!IS_PRODUCTION && process.env.KD_TEST_PADDLE_API) || paddle.api;
  const res = await fetch(`${base}/customers/${encodeURIComponent(customerId)}`, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
    // KD-124 round 1P: with Paddle or Loops silent this hung for over 45 s; 8 s, as the widget request.
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Paddle customers API ${res.status}`);
  const json = (await res.json()) as { data?: { email?: string } };
  return json.data?.email ?? null;
}

/** A Paddle transaction ID as Paddle writes them ("txn_" and 26 lowercase letters and digits). */
export const isTransactionId = (s: unknown): s is string => typeof s === "string" && /^txn_[a-z0-9]{26}$/.test(s);

export type TransactionCheck = "ours" | "pending" | "not_ours";

/**
 * Round 24 (/thanks): is this transaction a paid purchase of Kaleo Dock, in this
 * deployment's Paddle account? Paid or completed, with one of our two prices. Needs
 * PADDLE_API_KEY with read access to transactions. Not found, another product, or not
 * paid yet ("pending": the overlay can be a moment ahead of Paddle's records) never
 * reads as ours.
 */
export async function checkTransaction(transactionId: string): Promise<TransactionCheck> {
  const key = process.env.PADDLE_API_KEY;
  if (!key) throw new Error("PADDLE_API_KEY is not set");
  const base = (!IS_PRODUCTION && process.env.KD_TEST_PADDLE_API) || paddle.api;
  const res = await fetch(`${base}/transactions/${encodeURIComponent(transactionId)}`, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
    // KD-124 round 1P: with Paddle or Loops silent this hung for over 45 s; 8 s, as the widget request.
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 404) return "not_ours";
  if (!res.ok) throw new Error(`Paddle transactions API ${res.status}`);
  const json = (await res.json()) as { data?: { status?: string; items?: { price?: { id?: string }; price_id?: string }[] } };
  const d = json.data ?? {};
  const ourPrice = (d.items ?? []).some((i) => priceKindOf(i.price?.id ?? i.price_id));
  if (!ourPrice) return "not_ours";
  if (d.status === "completed" || d.status === "paid") return "ours";
  // Ready or billed: the payment is going through. Draft, canceled or past due never become a key here.
  return d.status === "ready" || d.status === "billed" ? "pending" : "not_ours";
}

/**
 * Support (24 Dec): the refunds and chargebacks Paddle has for a transaction, in the shape the
 * webhook gets them, so scripts/support/license.mjs can hand each to onAdjustment(), the same
 * rule the webhook applies. Needs PADDLE_API_KEY with read access to adjustments.
 */
export async function adjustmentsFor(transactionId: string): Promise<Adjustment[]> {
  const key = process.env.PADDLE_API_KEY;
  if (!key) throw new Error("PADDLE_API_KEY is not set");
  const base = (!IS_PRODUCTION && process.env.KD_TEST_PADDLE_API) || paddle.api;
  const res = await fetch(`${base}/adjustments?transaction_id=${encodeURIComponent(transactionId)}`, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Paddle adjustments API ${res.status}`);
  const json = (await res.json()) as { data?: Adjustment[] };
  return (json.data ?? []).filter((a) => a.transaction_id === transactionId);
}
