import "server-only";
import { db } from "./db";
import { deriveKey, ENV, hashKey, MAX_DEVICES, normalizeKey } from "./license";
import { sendLicenseEmail } from "./licenseEmail";
import { deactivate, isFullRefund, onAdjustment } from "./licenseStore";
import { adjustmentsFor, isTransactionId, salesSince } from "./paddleWebhook";

/**
 * Support (24 December): what the owner does by hand when a customer writes, for
 * scripts/support/license.mjs. Every change goes through the functions the site itself uses
 * (deactivate, onAdjustment, sendLicenseEmail, deriveKey), so there is no second truth, and
 * each one writes a line to support_log with the time and the reason.
 */

export type SupportPc = { n: number; deviceHash: string; activatedAt: Date; lastSeenAt: Date | null; releasedAt: Date | null };
export type SupportLicense = {
  id: string;
  env: string;
  transactionId: string;
  email: string | null;
  createdAt: Date;
  emailedAt: Date | null;
  revokedAt: Date | null; revokedReason: string | null;
  paid: string | null;
  /** What was paid, as stored (cents and currency), to tell a full refund from a partial one (KD-272). */
  paidTotal: number | null;
  currency: string | null;
  /** The key's last 4 characters, or null when this file's LICENSE_KEY_SECRET doesn't give the stored key (KD-198). */
  keyEnd: string | null;
  /** KD-198 (round 1Z): the key worked out here is the one stored for the purchase. */
  keyOk: boolean;
  pcs: SupportPc[];
  inUse: number;
  max: number;
};

export const NOT_THE_KEY =
  "the key this support file works out isn't the one stored for this purchase: its LICENSE_KEY_SECRET isn't the shop's. Nothing was sent. Put the shop's own LICENSE_KEY_SECRET in the file (your password manager, \"Kaleo license key secret (production)\").";
/** KD-204 (round 1Z): a purchase whose address the site never got from Paddle. */
export const NO_ADDRESS = (txn: string) =>
  `no address is stored for this purchase (the site couldn't read it from Paddle when it came in). Look it up in Paddle (Transactions, ${txn}, Customer), then run: resend ${txn} --to <address> --reason "..."`;

/** The last four characters of the key, never the whole key. */
const keyEnd = (transactionId: string) => deriveKey(transactionId).slice(-4);

/** Licenses by the buyer's email (any case), Paddle transaction ID, the whole key or its last 4 characters, in this environment. */
export async function findLicenses(query: string): Promise<SupportLicense[]> {
  const q = query.trim();
  const byTxn = isTransactionId(q);
  // KD-193 (round 1Y): a buyer who lost their mail address may still have the key, or its end. The
  // key isn't stored (it is derived from the transaction), so these go through every license of this
  // shop and derive each one's key: fine for the numbers of a small shop.
  const whole = normalizeKey(q);
  const end = !whole && /^[2-9A-HJKMNP-TV-Z]{4}$/i.test(q) ? q.toUpperCase() : null;
  if (whole || end) {
    // The whole key by its stored hash (right whatever this file's secret); its end by working each
    // key out, which only finds purchases whose key this file's secret gives (KD-198).
    const all = await db().query<{ paddle_transaction_id: string; key_hash: string }>("select paddle_transaction_id, key_hash from licenses where env = $1 order by created_at", [ENV]);
    const hits = all.rows.filter((r) => (whole ? hashKey(whole) === r.key_hash : hashKey(deriveKey(r.paddle_transaction_id)) === r.key_hash && keyEnd(r.paddle_transaction_id) === end));
    const out: SupportLicense[] = [];
    for (const h of hits) out.push(...(await findLicenses(h.paddle_transaction_id)));
    return out;
  }
  const { rows } = await db().query<{
    id: string; env: string; paddle_transaction_id: string; key_hash: string; email: string | null; created_at: Date;
    emailed_at: Date | null; revoked_at: Date | null; revoked_reason: string | null; paid_total: string | null; currency_code: string | null;
  }>(
    `select id, env, paddle_transaction_id, key_hash, email, created_at, emailed_at, revoked_at, revoked_reason, paid_total, currency_code
       from licenses where env = $2 and ${byTxn ? "paddle_transaction_id = $1" : "lower(email) = lower($1)"}
      order by created_at`,
    [q, ENV],
  );
  const out: SupportLicense[] = [];
  for (const r of rows) {
    const acts = await db().query<{ device_hash: string; activated_at: Date; last_seen_at: Date | null; released_at: Date | null }>(
      "select device_hash, activated_at, last_seen_at, released_at from activations where license_id = $1 order by activated_at",
      [r.id],
    );
    const pcs = acts.rows.map((a, i) => ({ n: i + 1, deviceHash: a.device_hash, activatedAt: a.activated_at, lastSeenAt: a.last_seen_at, releasedAt: a.released_at }));
    out.push({
      id: r.id,
      env: r.env,
      transactionId: r.paddle_transaction_id,
      email: r.email,
      createdAt: r.created_at,
      emailedAt: r.emailed_at,
      revokedAt: r.revoked_at,
      revokedReason: r.revoked_reason,
      paid: r.paid_total === null ? null : `${(Number(r.paid_total) / 100).toFixed(2)} ${r.currency_code ?? ""}`.trim(),
      paidTotal: r.paid_total === null ? null : Number(r.paid_total),
      currency: r.currency_code,
      keyOk: hashKey(deriveKey(r.paddle_transaction_id)) === r.key_hash,
      keyEnd: hashKey(deriveKey(r.paddle_transaction_id)) === r.key_hash ? keyEnd(r.paddle_transaction_id) : null,
      pcs,
      inUse: pcs.filter((p) => !p.releasedAt).length,
      max: MAX_DEVICES,
    });
  }
  return out;
}

async function log(licenseId: string, action: string, detail: string, reason: string) {
  await db().query("insert into support_log (license_id, action, detail, reason) values ($1, $2, $3, $4)", [licenseId, action, detail, reason]);
}

/** Free one PC's spot: the app's own "Release this PC", done for the customer. */
export async function releasePc(lic: SupportLicense, pc: SupportPc, reason: string) {
  // "support": that PC stays off until its owner types the key in again (validate reason "support").
  const r = await deactivate(deriveKey(lic.transactionId), pc.deviceHash, "support");
  if (!r.ok || !("released" in r)) throw new Error(`release refused: ${r.ok ? "unexpected answer" : r.error}`);
  await log(lic.id, "release", `PC ${pc.n} (${pc.deviceHash.slice(0, 8)}) released: ${r.released ? "yes" : "already free"}; ${r.devices.used} of ${r.devices.max} in use`, reason);
  return r;
}

/** Send the key email again, to the address of the purchase. */
/**
 * Send the key email again, to the purchase's address. KD-193 (round 1Y): with `to`, a buyer who lost
 * the address they paid with (checked by hand against Paddle first, docs/support.md mail 1) gets it
 * at the new one, and the purchase keeps that address from then on.
 */
export async function resendKey(lic: SupportLicense, reason: string, to?: string) {
  if (lic.revokedAt) throw new Error("this license is refunded; no key to send");
  // KD-198 (round 1Z): never mail a key that isn't the purchase's own. A support file with another
  // LICENSE_KEY_SECRET (the preview's, a new one) works out keys the site refuses.
  if (!lic.keyOk) throw new Error(NOT_THE_KEY);
  const address = to?.trim() || lic.email;
  if (!address) throw new Error(NO_ADDRESS(lic.transactionId));
  if (to !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) throw new Error(`${to} isn't an email address. Nothing was changed.`);
  await sendLicenseEmail(address, deriveKey(lic.transactionId), lic.transactionId, `license-${lic.transactionId}-resend-${Date.now()}`);
  await db().query("update licenses set emailed_at = now(), email_claimed_at = null, email = $2 where id = $1", [lic.id, address]);
  await log(lic.id, "resend", to ? "key email sent to a new address; the purchase has that address now" : "key email sent again to the purchase's address", reason);
}

/**
 * Mark the license refunded, only if Paddle says so: each of the transaction's adjustments goes
 * through onAdjustment, the webhook's own rule (an approved full refund, or a chargeback that
 * isn't rejected and hasn't been won back; KD-138). The license ends as Paddle's adjustments say,
 * whichever order they come in. Logged only when the state changed.
 */
export async function refundIfPaddleSays(lic: SupportLicense, reason: string): Promise<{ revoked: boolean; changed: boolean; seen: number; waiting: number; waitingPartial: number }> {
  const adjustments = await adjustmentsFor(lic.transactionId);
  // KD-193 (round 1Y): a refund made in Paddle that still waits for Paddle's approval. It is made,
  // not missing: the answer says so instead of "refund it in Paddle first". KD-272 (round 2E): only a
  // full one ends the key once approved (the webhook's own rule, isFullRefund); a partial one never does.
  const pending = adjustments.filter((a) => a.action === "refund" && a.status === "pending_approval");
  const paid = { total: lic.paidTotal, currency: lic.currency };
  const waiting = pending.filter((a) => isFullRefund({ ...a, status: "approved" }, paid)).length;
  const waitingPartial = pending.length - waiting;
  let state: "ignored" | "revoked" | "active" = lic.revokedAt ? "revoked" : "active";
  for (const a of adjustments) {
    const r = await onAdjustment(a);
    if (r !== "ignored") state = r;
  }
  const revoked = state === "revoked";
  const changed = revoked !== !!lic.revokedAt;
  if (changed) await log(lic.id, "refund", `${revoked ? "revoked: Paddle has a full refund or a chargeback" : "active again: Paddle won the chargeback back"} (${adjustments.length} adjustment${adjustments.length === 1 ? "" : "s"})`, reason);
  return { revoked, changed, seen: adjustments.length, waiting, waitingPartial };
}

/**
 * KD-139: purchases older than `minutes` whose key email Loops hasn't confirmed (and that aren't
 * refunded), oldest first, with whether a delivery holds the claim to send it right now.
 */
export async function unsentPurchases(minutes = 10) {
  const { rows } = await db().query<{ paddle_transaction_id: string; email: string | null; created_at: Date; email_claimed_at: Date | null }>(
    `select paddle_transaction_id, email, created_at, email_claimed_at from licenses
      where env = $1 and emailed_at is null and revoked_at is null and created_at < now() - make_interval(mins => $2)
      order by created_at`,
    [ENV, minutes],
  );
  return rows.map((r) => ({ transactionId: r.paddle_transaction_id, email: r.email, createdAt: r.created_at, claimedAt: r.email_claimed_at }));
}

/**
 * KD-199 (round 1Z): Paddle's sales of the last `days` days that have no license here, oldest first.
 * The site never heard of these (Paddle's notice refused, for example a wrong PADDLE_WEBHOOK_SECRET),
 * so `find` doesn't know them either.
 */
export async function salesWithoutLicense(days = 3, minutesOld = 10) {
  // Round 2E: a sale of the last minutes may simply not have reached the site yet; it isn't lost.
  const before = Date.now() - minutesOld * 60_000;
  const sales = (await salesSince(new Date(Date.now() - days * 86_400_000))).filter((s) => Date.parse(s.createdAt) <= before);
  if (!sales.length) return [];
  const { rows } = await db().query<{ paddle_transaction_id: string }>("select paddle_transaction_id from licenses where env = $1 and paddle_transaction_id = any($2)", [ENV, sales.map((s) => s.id)]);
  const have = new Set(rows.map((r) => r.paddle_transaction_id));
  return sales.filter((s) => !have.has(s.id)).reverse();
}

/**
 * Round 2E: how many stored keys this support file's LICENSE_KEY_SECRET gives. A search by key (or its
 * last 4) that finds nothing with a wrong secret must say so, not just "No license".
 */
export async function keySecretCheck(): Promise<{ total: number; matching: number }> {
  const { rows } = await db().query<{ paddle_transaction_id: string; key_hash: string }>("select paddle_transaction_id, key_hash from licenses where env = $1", [ENV]);
  return { total: rows.length, matching: rows.filter((r) => hashKey(deriveKey(r.paddle_transaction_id)) === r.key_hash).length };
}

/** The last lines of the support log for a license, newest first. */
export async function supportLog(licenseId: string) {
  const { rows } = await db().query<{ at: Date; action: string; detail: string | null; reason: string }>(
    "select at, action, detail, reason from support_log where license_id = $1 order by at desc limit 10",
    [licenseId],
  );
  return rows;
}

/** Close the pool, so the script can end. */
export async function closeDb() {
  await db().end();
}
