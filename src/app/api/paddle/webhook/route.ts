import { after, NextResponse } from "next/server";
import { VISIT } from "@/lib/countEvents";
import { priceKindOf } from "@/lib/paddle";
import { money, sendToAmplitude, serverEvent } from "@/lib/server/amplitude";
import { onAdjustment, onTransactionCompleted, type Adjustment } from "@/lib/server/licenseStore";
import { verifyPaddleSignature } from "@/lib/server/paddleWebhook";

/**
 * Paddle notifications (checkout round). Subscribed events:
 *   transaction.completed       one license key per purchase, emailed once
 *   adjustment.created/updated  a full refund or a chargeback revokes the key; a chargeback
 *                               Paddle wins back gives it back (see revocation() and
 *                               isFullRefund() in licenseStore.ts)
 * Every request must carry a valid Paddle-Signature for PADDLE_WEBHOOK_SECRET
 * (the sandbox secret on previews, the live one in production); anything else
 * gets 401 and does nothing. Repeats are harmless: one key per transaction ID.
 * A 500 makes Paddle retry later (for example when the email couldn't be sent).
 * A paid order, a refund and a license email that failed are also counted (lib/server/amplitude.ts),
 * after the answer, each once however often Paddle repeats itself. No name, email or order number goes.
 */
export const dynamic = "force-dynamic";

type Item = { price?: { id?: string }; price_id?: string };
type Event = {
  event_type?: string;
  data?: {
    id?: string;
    status?: string;
    customer_id?: string;
    currency_code?: string;
    items?: Item[];
    custom_data?: { visit?: unknown } | null;
    details?: { totals?: { total?: string } };
  } & Adjustment;
};

export async function POST(req: Request) {
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  const raw = await req.text();
  // Launch check: a missing secret refused every event without a word in the logs.
  if (!secret) console.error("[paddle webhook] PADDLE_WEBHOOK_SECRET is not set: every event is refused (401) and no license is issued.");
  if (!secret || !verifyPaddleSignature(raw, req.headers.get("paddle-signature"), secret)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  let event: Event;
  try {
    event = JSON.parse(raw) as Event;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const d = event.data ?? {};
  try {
    if (event.event_type === "transaction.completed") {
      const priceId = (d.items ?? []).map((i) => i.price?.id ?? i.price_id).find((id) => priceKindOf(id));
      // Only our two Kaleo Dock prices make a key; anything else is acknowledged and ignored.
      const total = Number(d.details?.totals?.total);
      if (priceId && d.id && d.customer_id) {
        const id = d.id;
        const sent = d.custom_data?.visit;
        const visit = typeof sent === "string" && VISIT.test(sent) ? sent : null;
        try {
          await onTransactionCompleted({ transactionId: id, customerId: d.customer_id, priceId, paidTotal: Number.isFinite(total) ? total : null, currency: d.currency_code ?? null });
        } catch (err) {
          // Another delivery that is sending the email right now is no failure.
          if (!(err instanceof Error && err.message.includes("being sent by another"))) after(() => sendToAmplitude([serverEvent("Key Email Failed", id, visit)]));
          throw err;
        }
        // An order for nothing (our own tests with a 100% discount) is no sale.
        if (total > 0) after(() => sendToAmplitude([serverEvent("Purchase Completed", id, visit, { price: priceKindOf(priceId) ?? "other", ...money(total, d.currency_code) })]));
      }
    } else if (event.event_type === "adjustment.created" || event.event_type === "adjustment.updated") {
      // A full refund (approved) or a chargeback revokes; partial refunds, pending ones and
      // chargeback warnings don't; a chargeback_reverse (or the chargeback marked reversed) undoes
      // a chargeback, never a refund. One that can't be applied throws: 500, Paddle retries.
      const done = await onAdjustment(d);
      if (done === "revoked" && d.transaction_id) {
        const id = d.transaction_id;
        after(() => sendToAmplitude([serverEvent("Purchase Refunded", id, null)]));
      }
    }
  } catch (err) {
    console.error("[paddle webhook]", event.event_type, err instanceof Error ? err.message : err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
