import "server-only";
import { db } from "./db";
import { deriveKey, ENV, MAX_DEVICES } from "./license";
import { sendLicenseEmail } from "./licenseEmail";
import { deactivate, onAdjustment } from "./licenseStore";
import { adjustmentsFor, isTransactionId } from "./paddleWebhook";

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
  keyEnd: string;
  pcs: SupportPc[];
  inUse: number;
  max: number;
};

/** The last four characters of the key, never the whole key. */
const keyEnd = (transactionId: string) => deriveKey(transactionId).slice(-4);

/** Licenses by the buyer's email (any case) or by Paddle transaction ID, in this environment. */
export async function findLicenses(query: string): Promise<SupportLicense[]> {
  const q = query.trim();
  const byTxn = isTransactionId(q);
  const { rows } = await db().query<{
    id: string; env: string; paddle_transaction_id: string; email: string | null; created_at: Date;
    emailed_at: Date | null; revoked_at: Date | null; revoked_reason: string | null; paid_total: string | null; currency_code: string | null;
  }>(
    `select id, env, paddle_transaction_id, email, created_at, emailed_at, revoked_at, revoked_reason, paid_total, currency_code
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
      keyEnd: keyEnd(r.paddle_transaction_id),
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
export async function resendKey(lic: SupportLicense, reason: string) {
  if (lic.revokedAt) throw new Error("this license is refunded; no key to send");
  if (!lic.email) throw new Error("no email on this license");
  await sendLicenseEmail(lic.email, deriveKey(lic.transactionId), lic.transactionId, `license-${lic.transactionId}-resend-${Date.now()}`);
  await db().query("update licenses set emailed_at = now(), email_claimed_at = null where id = $1", [lic.id]);
  await log(lic.id, "resend", `key email sent again to the purchase's address`, reason);
}

/**
 * Mark the license refunded, only if Paddle says so: each of the transaction's adjustments goes
 * through onAdjustment, the webhook's own rule (an approved full refund, or a chargeback that
 * isn't rejected and hasn't been won back; KD-138). The license ends as Paddle's adjustments say,
 * whichever order they come in. Logged only when the state changed.
 */
export async function refundIfPaddleSays(lic: SupportLicense, reason: string): Promise<{ revoked: boolean; changed: boolean; seen: number }> {
  const adjustments = await adjustmentsFor(lic.transactionId);
  let state: "ignored" | "revoked" | "active" = lic.revokedAt ? "revoked" : "active";
  for (const a of adjustments) {
    const r = await onAdjustment(a);
    if (r !== "ignored") state = r;
  }
  const revoked = state === "revoked";
  const changed = revoked !== !!lic.revokedAt;
  if (changed) await log(lic.id, "refund", `${revoked ? "revoked: Paddle has a full refund or a chargeback" : "active again: Paddle won the chargeback back"} (${adjustments.length} adjustment${adjustments.length === 1 ? "" : "s"})`, reason);
  return { revoked, changed, seen: adjustments.length };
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
