import { NextResponse } from "next/server";
import { priceKindOf } from "@/lib/paddle";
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
      if (priceId && d.id && d.customer_id)
        await onTransactionCompleted({ transactionId: d.id, customerId: d.customer_id, priceId, paidTotal: Number.isFinite(total) ? total : null, currency: d.currency_code ?? null });
    } else if (event.event_type === "adjustment.created" || event.event_type === "adjustment.updated") {
      // A full refund (approved) or a chargeback revokes; partial refunds, pending ones and
      // chargeback warnings don't; a chargeback_reverse (or the chargeback marked reversed) undoes
      // a chargeback, never a refund. One that can't be applied throws: 500, Paddle retries.
      await onAdjustment(d);
    }
  } catch (err) {
    console.error("[paddle webhook]", event.event_type, err instanceof Error ? err.message : err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
