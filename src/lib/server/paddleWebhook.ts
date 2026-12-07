import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { IS_PRODUCTION, paddle } from "@/lib/paddle";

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
  });
  if (!res.ok) throw new Error(`Paddle customers API ${res.status}`);
  const json = (await res.json()) as { data?: { email?: string } };
  return json.data?.email ?? null;
}
