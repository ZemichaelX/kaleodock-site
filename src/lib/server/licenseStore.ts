import "server-only";
import type { PoolClient } from "pg";
import { db, tx } from "./db";
import { activationToken, deriveKey, ENV, hashKey, MAX_DEVICES } from "./license";
import { customerEmail } from "./paddleWebhook";
import { sendLicenseEmail } from "./licenseEmail";

type LicenseRow = { id: string; email: string | null; emailed_at: Date | null; revoked_at: Date | null };

/** How long a delivery may hold the email claim before another may take it (KD-139). */
export const EMAIL_CLAIM_MINUTES = 5;

/**
 * transaction.completed: one license per Paddle transaction (the unique transaction
 * ID makes a repeated event a no-op), then the key email, once.
 *
 * KD-139: emailed_at is written only after Loops has taken the email. Before sending, a delivery
 * claims the send (email_claimed_at, with its time); a second delivery meanwhile answers 500, so
 * Paddle tries again later. A claim older than EMAIL_CLAIM_MINUTES may be taken again: the first
 * process ended, or the database went away before emailed_at was written. Every send of a
 * purchase uses the purchase's own idempotency key, so if Loops did take the first, the repeat
 * is answered 409 and nobody gets two. Until emailed_at is written, every delivery fails, so
 * Paddle keeps trying; scripts/support/license.mjs unsent lists any purchase left without it.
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
  if (!lic) throw new Error(`no license for ${t.transactionId} after insert`);
  if (lic.emailed_at || lic.revoked_at) return { created: true, emailed: false };
  let email = lic.email;
  if (!email) {
    email = await customerEmail(t.customerId);
    if (!email) throw new Error("no email for customer");
    await db().query("update licenses set email = $2 where id = $1", [lic.id, email]);
  }
  const claim = await db().query(
    `update licenses set email_claimed_at = now()
      where id = $1 and emailed_at is null and revoked_at is null
        and (email_claimed_at is null or email_claimed_at < now() - make_interval(mins => $2))
      returning id`,
    [lic.id, EMAIL_CLAIM_MINUTES],
  );
  if (!claim.rowCount) {
    const now = await db().query<{ emailed_at: Date | null; revoked_at: Date | null }>("select emailed_at, revoked_at from licenses where id = $1", [lic.id]);
    if (now.rows[0]?.emailed_at || now.rows[0]?.revoked_at) return { created: true, emailed: false };
    // Another delivery is sending right now. Fail, so Paddle comes back once it has finished (or died).
    throw new Error(`key email for ${t.transactionId} is being sent by another delivery`);
  }
  try {
    await sendLicenseEmail(email, key, t.transactionId);
  } catch (err) {
    // Best effort: if the database is away too, the claim simply runs out.
    await db().query("update licenses set email_claimed_at = null where id = $1 and emailed_at is null", [lic.id]).catch(() => {});
    throw err;
  }
  // Loops has it. If this write fails, the webhook answers 500; Paddle's retry takes the claim
  // after EMAIL_CLAIM_MINUTES, Loops answers 409 for the same idempotency key, and this runs again.
  await db().query("update licenses set emailed_at = now(), email_claimed_at = null where id = $1", [lic.id]);
  return { created: true, emailed: true };
}

export type Adjustment = {
  id?: string;
  action?: string;
  type?: string;
  status?: string;
  transaction_id?: string;
  currency_code?: string;
  updated_at?: string;
  items?: { type?: string }[];
  totals?: { total?: string; currency_code?: string };
};

/** The adjustments that can change a key: refunds, chargebacks and their reversals. Warnings never do. */
const COUNTED = new Set(["refund", "chargeback", "chargeback_reverse"]);

/**
 * Is this an approved refund of the whole purchase? Paddle doesn't always say so at the top: a
 * full refund made in the dashboard arrives as type "partial" with one item of type "full". So a
 * refund counts as full when every item is "full", or when the refunded total equals what was
 * paid (one item, quantity 1). The top-level type alone is never trusted. A refund is final:
 * Paddle reverses only chargebacks and credits.
 */
export function isFullRefund(a: Adjustment, paid: { total: number | null; currency: string | null } | null): boolean {
  if (a.action !== "refund" || a.status !== "approved") return false;
  const items = a.items ?? [];
  if (items.length > 0 && items.every((i) => i.type === "full")) return true;
  const refunded = Number(a.totals?.total);
  const currency = a.totals?.currency_code ?? a.currency_code;
  return !!paid && paid.total !== null && Number.isFinite(refunded) && refunded === paid.total && (!paid.currency || !currency || paid.currency === currency);
}

export type StoredAdjustment = { action: string; status: string | null; full_refund: boolean };

/**
 * KD-138: what a license's adjustments, all together, mean for its key. In Paddle's words
 * (paddle-openapi, AdjustmentAction and AdjustmentStatus): a chargeback is "automatically created
 * by Paddle when a customer successfully disputes a charge"; a chargeback_reverse is "automatically
 * created by Paddle when Paddle contests a chargeback successfully", and the chargeback's own status
 * then becomes "reversed"; a chargeback_warning is a "warning of an upcoming chargeback", money not
 * yet moved, so it never revokes.
 * - An approved full refund revokes, for good.
 * - Otherwise chargebacks that aren't rejected, less those undone (marked reversed, or answered by a
 *   chargeback_reverse that isn't rejected; either sign counts once), revoke while any remain.
 * The answer depends only on the set, so the order the events came in doesn't matter.
 */
export function revocation(adjs: StoredAdjustment[]): "refund" | "chargeback" | null {
  if (adjs.some((a) => a.action === "refund" && a.full_refund)) return "refund";
  const chargebacks = adjs.filter((a) => a.action === "chargeback" && a.status !== "rejected");
  const markedReversed = chargebacks.filter((a) => a.status === "reversed").length;
  const reverses = adjs.filter((a) => a.action === "chargeback_reverse" && a.status !== "rejected").length;
  return chargebacks.length - Math.max(markedReversed, reverses) > 0 ? "chargeback" : null;
}

/**
 * adjustment.created / adjustment.updated. Keeps the adjustment (the newest copy by Paddle's
 * updated_at wins), then sets the key's state from all of the license's adjustments: "revoked",
 * "active" (a won dispute gives a key back; a refund is never undone), or "ignored" for actions that
 * can't change a key. Throws when a counted adjustment can't be applied (no license for the
 * transaction yet, no adjustment ID, or the database fails), so the webhook answers 500 and Paddle
 * retries.
 */
export async function onAdjustment(a: Adjustment): Promise<"ignored" | "revoked" | "active"> {
  if (!a.transaction_id || !a.action || !COUNTED.has(a.action)) return "ignored";
  if (!a.id) throw new Error(`adjustment for ${a.transaction_id} has no ID`);
  const adjId = a.id;
  const txnId = a.transaction_id;
  return tx(async (c) => {
    const { rows } = await c.query<{ id: string; paid_total: string | null; currency_code: string | null; revoked_reason: string | null }>(
      "select id, paid_total, currency_code, revoked_reason from licenses where paddle_transaction_id = $1 and env = $2 for update",
      [txnId, ENV],
    );
    const lic = rows[0];
    if (!lic) {
      // Nothing to change for a refund that wouldn't revoke anyway (or another product's).
      if (a.action === "refund" && !isFullRefund(a, null)) return "ignored";
      throw new Error(`no license for ${txnId} to adjust`);
    }
    const paid = { total: lic.paid_total === null ? null : Number(lic.paid_total), currency: lic.currency_code };
    await c.query(
      `insert into license_adjustments (id, license_id, action, status, full_refund, updated_at) values ($1, $2, $3, $4, $5, $6)
       on conflict (id) do update set status = excluded.status, full_refund = excluded.full_refund, updated_at = excluded.updated_at
        where license_adjustments.updated_at is null or excluded.updated_at is null or excluded.updated_at >= license_adjustments.updated_at`,
      [adjId, lic.id, a.action, a.status ?? null, isFullRefund(a, paid), a.updated_at ?? null],
    );
    const all = await c.query<StoredAdjustment>("select action, status, full_refund from license_adjustments where license_id = $1", [lic.id]);
    const why = revocation(all.rows);
    if (why) {
      // A refund stays the reason once it is one.
      await c.query(
        `update licenses set revoked_at = coalesce(revoked_at, now()),
                revoked_reason = case when revoked_reason = 'refund' then 'refund' else $2 end where id = $1`,
        [lic.id, why],
      );
      return "revoked";
    }
    // Only a chargeback is undone; a key revoked for a refund (or before reasons were kept) stays so.
    await c.query("update licenses set revoked_at = null, revoked_reason = null where id = $1 and revoked_reason = 'chargeback'", [lic.id]);
    const after = await c.query<{ revoked_at: Date | null }>("select revoked_at from licenses where id = $1", [lic.id]);
    return after.rows[0]?.revoked_at ? "revoked" : "active";
  });
}

export type LicenseResult =
  | { ok: true; token: string; expiresAt: string; devices: { used: number; max: number } }
  | { ok: true; released: boolean; devices: { used: number; max: number } }
  | { ok: false; error: "invalid_key" | "revoked" | "device_limit" | "not_activated"; devices?: { used: number; max: number }; reason?: "refund" | "support" };

/**
 * The revoked answer (24 Dec, for the app's KD-137): a refunded key says so, reason "refund", and
 * stays off for good; a chargeback says nothing more, so the app says the key is no longer active
 * and keeps asking, since a dispute Paddle wins turns it on again (onAdjustment).
 */
function revokedAnswer(reason: string | null): LicenseResult {
  return reason === "refund" ? { ok: false, error: "revoked", reason: "refund" } : { ok: false, error: "revoked" };
}

type Queryable = Pick<PoolClient, "query">;

async function findLicense(c: Queryable, keyHash: string, lock: boolean) {
  const { rows } = await c.query<{ id: string; revoked_at: Date | null; revoked_reason: string | null }>(
    `select id, revoked_at, revoked_reason from licenses where key_hash = $1 and env = $2${lock ? " for update" : ""}`,
    [keyHash, ENV],
  );
  return rows[0] ?? null;
}

/** Activate a device: the same device again is fine; a fourth device is refused. */
export async function activate(key: string, device: string): Promise<LicenseResult> {
  return tx(async (c) => {
    const lic = await findLicense(c, hashKey(key), true);
    if (!lic) return { ok: false, error: "invalid_key" };
    if (lic.revoked_at) return revokedAnswer(lic.revoked_reason);
    const live = await c.query<{ device_hash: string }>("select device_hash from activations where license_id = $1 and released_at is null", [lic.id]);
    const has = live.rows.some((r) => r.device_hash === device);
    if (!has && live.rows.length >= MAX_DEVICES) return { ok: false, error: "device_limit", devices: { used: live.rows.length, max: MAX_DEVICES } };
    // Support (24 Dec): when a PC last checked in, so a lost PC can be told from the others.
    if (!has) await c.query("insert into activations (license_id, device_hash, last_seen_at) values ($1, $2, now())", [lic.id, device]);
    else await c.query("update activations set last_seen_at = now() where license_id = $1 and device_hash = $2 and released_at is null", [lic.id, device]);
    return { ok: true, ...activationToken(lic.id, device), devices: { used: live.rows.length + (has ? 0 : 1), max: MAX_DEVICES } };
  });
}

/**
 * Free a device's slot. `by` "support": the owner released it with scripts/support/license.mjs, and
 * the PC stays off (validate says reason "support") until its key is typed in again. The app's own
 * release (Release this PC, uninstall) leaves no mark, so the app may ask for its spot again.
 */
export async function deactivate(key: string, device: string, by: "app" | "support" = "app"): Promise<LicenseResult> {
  return tx(async (c) => {
    const lic = await findLicense(c, hashKey(key), true);
    if (!lic) return { ok: false, error: "invalid_key" };
    const r = await c.query(
      "update activations set released_at = now(), released_by = $3 where license_id = $1 and device_hash = $2 and released_at is null",
      [lic.id, device, by === "support" ? "support" : null],
    );
    const used = await c.query<{ n: number }>("select count(*)::int as n from activations where license_id = $1 and released_at is null", [lic.id]);
    return { ok: true, released: (r.rowCount ?? 0) > 0, devices: { used: used.rows[0].n, max: MAX_DEVICES } };
  });
}

/** Is this device's activation still good? A fresh token if so. */
export async function validate(key: string, device: string): Promise<LicenseResult> {
  const lic = await findLicense(db(), hashKey(key), false);
  if (!lic) return { ok: false, error: "invalid_key" };
  if (lic.revoked_at) return revokedAnswer(lic.revoked_reason);
  const live = await db().query<{ device_hash: string }>("select device_hash from activations where license_id = $1 and released_at is null", [lic.id]);
  if (!live.rows.some((r) => r.device_hash === device)) {
    // The app asks for its spot again by itself after a not_activated it didn't cause (two Windows
    // accounts on one PC share a spot). A PC support released must not: "support" says so.
    const last = await db().query<{ released_by: string | null }>(
      "select released_by from activations where license_id = $1 and device_hash = $2 and released_at is not null order by released_at desc limit 1",
      [lic.id, device],
    );
    const bySupport = last.rows[0]?.released_by === "support";
    return { ok: false, error: "not_activated", devices: { used: live.rows.length, max: MAX_DEVICES }, ...(bySupport ? { reason: "support" as const } : {}) };
  }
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
