import "server-only";
import type { PoolClient } from "pg";
import { db, tx } from "./db";
import { activationToken, deriveKey, ENV, hashKey, MAX_DEVICES } from "./license";
import { customerEmail } from "./paddleWebhook";
import { sendLicenseEmail } from "./licenseEmail";

type LicenseRow = { id: string; email: string | null; emailed_at: Date | null; revoked_at: Date | null };

/**
 * transaction.completed: one license per Paddle transaction (the unique transaction
 * ID makes a repeated event a no-op), then the key email, once. The email slot is
 * claimed in the database before sending; if sending fails the claim is released
 * and the error goes back to Paddle, which retries. The retry derives the same key.
 */
export async function onTransactionCompleted(t: { transactionId: string; customerId: string; priceId: string; paidTotal: number | null; currency: string | null }) {
  const key = deriveKey(t.transactionId);
  await db().query(
    `insert into licenses (key_hash, env, paddle_transaction_id, paddle_customer_id, price_id, paid_total, currency_code)
     values ($1, $2, $3, $4, $5, $6, $7) on conflict (paddle_transaction_id) do nothing`,
    [hashKey(key), ENV, t.transactionId, t.customerId, t.priceId, t.paidTotal, t.currency],
  );
  const { rows } = await db().query<LicenseRow>("select id, email, emailed_at, revoked_at from licenses where paddle_transaction_id = $1", [t.transactionId]);
  const lic = rows[0];
  if (!lic || lic.emailed_at || lic.revoked_at) return { created: true, emailed: false };
  let email = lic.email;
  if (!email) {
    email = await customerEmail(t.customerId);
    if (!email) throw new Error("no email for customer");
    await db().query("update licenses set email = $2 where id = $1", [lic.id, email]);
  }
  const claim = await db().query("update licenses set emailed_at = now() where id = $1 and emailed_at is null returning id", [lic.id]);
  if (!claim.rowCount) return { created: true, emailed: false };
  try {
    await sendLicenseEmail(email, key, t.transactionId);
  } catch (err) {
    await db().query("update licenses set emailed_at = null where id = $1", [lic.id]);
    throw err;
  }
  return { created: true, emailed: true };
}

export type Adjustment = {
  action?: string;
  type?: string;
  status?: string;
  transaction_id?: string;
  currency_code?: string;
  items?: { type?: string }[];
  totals?: { total?: string; currency_code?: string };
};

/**
 * Should this adjustment revoke the key? A chargeback (unless rejected) always does.
 * An approved refund does when it is full, which Paddle doesn't always say at the
 * top: a full refund made in the dashboard arrives as type "partial" with one item of
 * type "full". So a refund counts as full when every item is "full", or when the
 * refunded total equals what was paid (one item, quantity 1). The top-level type
 * alone is never trusted.
 */
export function revokes(a: Adjustment, paid: { total: number | null; currency: string | null } | null): boolean {
  if (a.action === "chargeback") return a.status !== "rejected";
  if (a.action !== "refund" || a.status !== "approved") return false;
  const items = a.items ?? [];
  if (items.length > 0 && items.every((i) => i.type === "full")) return true;
  const refunded = Number(a.totals?.total);
  const currency = a.totals?.currency_code ?? a.currency_code;
  return !!paid && paid.total !== null && Number.isFinite(refunded) && refunded === paid.total && (!paid.currency || !currency || paid.currency === currency);
}

/**
 * adjustment.created / adjustment.updated. Returns what happened; throws when a
 * revoking adjustment can't be applied (no license for the transaction yet, or the
 * database fails), so the webhook answers 500 and Paddle retries.
 */
export async function onAdjustment(a: Adjustment): Promise<"ignored" | "revoked"> {
  if (!a.transaction_id || (a.action !== "refund" && a.action !== "chargeback")) return "ignored";
  const { rows } = await db().query<{ paid_total: string | null; currency_code: string | null }>(
    "select paid_total, currency_code from licenses where paddle_transaction_id = $1 and env = $2",
    [a.transaction_id, ENV],
  );
  const lic = rows[0];
  const paid = lic ? { total: lic.paid_total === null ? null : Number(lic.paid_total), currency: lic.currency_code } : null;
  if (!revokes(a, paid)) return "ignored";
  if (!lic) throw new Error(`no license for ${a.transaction_id} to revoke`);
  const r = await db().query("update licenses set revoked_at = coalesce(revoked_at, now()) where paddle_transaction_id = $1 and env = $2", [a.transaction_id, ENV]);
  if (!r.rowCount) throw new Error(`revoking ${a.transaction_id} changed nothing`);
  return "revoked";
}

export type LicenseResult =
  | { ok: true; token: string; expiresAt: string; devices: { used: number; max: number } }
  | { ok: true; released: boolean; devices: { used: number; max: number } }
  | { ok: false; error: "invalid_key" | "revoked" | "device_limit" | "not_activated"; devices?: { used: number; max: number } };

type Queryable = Pick<PoolClient, "query">;

async function findLicense(c: Queryable, keyHash: string, lock: boolean) {
  const { rows } = await c.query<{ id: string; revoked_at: Date | null }>(
    `select id, revoked_at from licenses where key_hash = $1 and env = $2${lock ? " for update" : ""}`,
    [keyHash, ENV],
  );
  return rows[0] ?? null;
}

/** Activate a device: the same device again is fine; a fourth device is refused. */
export async function activate(key: string, device: string): Promise<LicenseResult> {
  return tx(async (c) => {
    const lic = await findLicense(c, hashKey(key), true);
    if (!lic) return { ok: false, error: "invalid_key" };
    if (lic.revoked_at) return { ok: false, error: "revoked" };
    const live = await c.query<{ device_hash: string }>("select device_hash from activations where license_id = $1 and released_at is null", [lic.id]);
    const has = live.rows.some((r) => r.device_hash === device);
    if (!has && live.rows.length >= MAX_DEVICES) return { ok: false, error: "device_limit", devices: { used: live.rows.length, max: MAX_DEVICES } };
    // Support (24 Dec): when a PC last checked in, so a lost PC can be told from the others.
    if (!has) await c.query("insert into activations (license_id, device_hash, last_seen_at) values ($1, $2, now())", [lic.id, device]);
    else await c.query("update activations set last_seen_at = now() where license_id = $1 and device_hash = $2 and released_at is null", [lic.id, device]);
    return { ok: true, ...activationToken(lic.id, device), devices: { used: live.rows.length + (has ? 0 : 1), max: MAX_DEVICES } };
  });
}

/** Free a device's slot. */
export async function deactivate(key: string, device: string): Promise<LicenseResult> {
  return tx(async (c) => {
    const lic = await findLicense(c, hashKey(key), true);
    if (!lic) return { ok: false, error: "invalid_key" };
    const r = await c.query("update activations set released_at = now() where license_id = $1 and device_hash = $2 and released_at is null", [lic.id, device]);
    const used = await c.query<{ n: number }>("select count(*)::int as n from activations where license_id = $1 and released_at is null", [lic.id]);
    return { ok: true, released: (r.rowCount ?? 0) > 0, devices: { used: used.rows[0].n, max: MAX_DEVICES } };
  });
}

/** Is this device's activation still good? A fresh token if so. */
export async function validate(key: string, device: string): Promise<LicenseResult> {
  const lic = await findLicense(db(), hashKey(key), false);
  if (!lic) return { ok: false, error: "invalid_key" };
  if (lic.revoked_at) return { ok: false, error: "revoked" };
  const live = await db().query<{ device_hash: string }>("select device_hash from activations where license_id = $1 and released_at is null", [lic.id]);
  if (!live.rows.some((r) => r.device_hash === device)) return { ok: false, error: "not_activated", devices: { used: live.rows.length, max: MAX_DEVICES } };
  await db().query("update activations set last_seen_at = now() where license_id = $1 and device_hash = $2 and released_at is null", [lic.id, device]);
  return { ok: true, ...activationToken(lic.id, device), devices: { used: live.rows.length, max: MAX_DEVICES } };
}

/**
 * Round 24 (/thanks): the key for a purchase, once the webhook has stored its license:
 * derived again from the transaction ID and checked against the stored hash (the key
 * itself is never stored). "pending" until the webhook has run; "revoked" after a full
 * refund or a chargeback.
 */
export async function keyForTransaction(transactionId: string): Promise<{ status: "ready"; key: string } | { status: "pending" | "revoked" }> {
  const { rows } = await db().query<{ key_hash: string; revoked_at: Date | null }>("select key_hash, revoked_at from licenses where paddle_transaction_id = $1 and env = $2", [transactionId, ENV]);
  const lic = rows[0];
  if (!lic) return { status: "pending" };
  if (lic.revoked_at) return { status: "revoked" };
  const key = deriveKey(transactionId);
  if (hashKey(key) !== lic.key_hash) throw new Error("stored key hash doesn't match the derived key");
  return { status: "ready", key };
}
