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
 * KD-188 (round 1Y): what a refusal from Paddle's API means, in words the owner can act on. A 403
 * is a key without the permission the call needs (Paddle's own list: customer.read,
 * transaction.read, adjustment.read), so it names that permission as Paddle's dashboard shows it.
 */
function paddleRefused(status: number, what: string, permission: string): Error {
  if (status === 403) return new Error(`Paddle refused to read ${what} (403): the API key needs ${permission}. In Paddle, My account, Settings, Authentication, API keys: edit the key, tick ${permission}, save. The key itself stays the same.`);
  if (status === 401) return new Error(`Paddle didn't accept the API key (401) reading ${what}: check PADDLE_API_KEY is a key of this shop (live or sandbox) and still active.`);
  return new Error(`Paddle ${what} API ${status}`);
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
  if (!res.ok) throw paddleRefused(res.status, "customers", "Customers: Read");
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
  if (!res.ok) throw paddleRefused(res.status, "transactions", "Transactions: Read");
  const json = (await res.json()) as { data?: { status?: string; items?: { price?: { id?: string }; price_id?: string }[] } };
  const d = json.data ?? {};
  const ourPrice = (d.items ?? []).some((i) => priceKindOf(i.price?.id ?? i.price_id));
  if (!ourPrice) return "not_ours";
  if (d.status === "completed" || d.status === "paid") return "ours";
  // Ready or billed: the payment is going through. Draft, canceled or past due never become a key here.
  return d.status === "ready" || d.status === "billed" ? "pending" : "not_ours";
}

/**
 * KD-199 (round 1Z): what Paddle sold of Kaleo Dock since `since` (paid or completed, one of our two
 * prices), newest first, so the support tool can list sales that never became a license here (a
 * wrong PADDLE_WEBHOOK_SECRET: Paddle's notices refused with 401, nothing in the database).
 * Needs PADDLE_API_KEY with Transactions: Read. At most 1,000.
 */
export async function salesSince(since: Date): Promise<{ id: string; createdAt: string; customerId: string | null }[]> {
  const key = process.env.PADDLE_API_KEY;
  if (!key) throw new Error("PADDLE_API_KEY is not set");
  const base = (!IS_PRODUCTION && process.env.KD_TEST_PADDLE_API) || paddle.api;
  const q = new URLSearchParams({ status: "paid,completed", "created_at[GTE]": since.toISOString(), per_page: "200", order_by: "created_at[DESC]" });
  let url: string | null = `${base}/transactions?${q}`;
  const out: { id: string; createdAt: string; customerId: string | null }[] = [];
  for (let page = 0; url && page < 5; page++) {
    const res: Response = await fetch(url, { headers: { Authorization: `Bearer ${key}` }, cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw paddleRefused(res.status, "transactions", "Transactions: Read");
    type T = { id?: string; created_at?: string; customer_id?: string | null; items?: { price?: { id?: string }; price_id?: string }[] };
    const json = (await res.json()) as { data?: T[]; meta?: { pagination?: { next?: string; has_more?: boolean } } };
    for (const t of json.data ?? []) {
      if (t.id && (t.items ?? []).some((i) => priceKindOf(i.price?.id ?? i.price_id))) out.push({ id: t.id, createdAt: t.created_at ?? "", customerId: t.customer_id ?? null });
    }
    const p = json.meta?.pagination;
    url = p?.has_more && p.next ? p.next : null;
  }
  return out;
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
  if (!res.ok) throw paddleRefused(res.status, "adjustments", "Adjustments: Read");
  const json = (await res.json()) as { data?: Adjustment[] };
  return (json.data ?? []).filter((a) => a.transaction_id === transactionId);
}
