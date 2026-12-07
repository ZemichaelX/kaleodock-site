import { NextResponse } from "next/server";
import { priceKindOf } from "@/lib/paddle";
import { onTransactionCompleted, revokeForTransaction } from "@/lib/server/licenseStore";
import { verifyPaddleSignature } from "@/lib/server/paddleWebhook";

/**
 * Paddle notifications (checkout round). Subscribed events:
 *   transaction.completed       one license key per purchase, emailed once
 *   adjustment.created/updated  a full refund or a chargeback revokes the key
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
    items?: Item[];
    action?: string;
    type?: string;
    transaction_id?: string;
  };
};

export async function POST(req: Request) {
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  const raw = await req.text();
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
      if (priceId && d.id && d.customer_id) await onTransactionCompleted({ transactionId: d.id, customerId: d.customer_id, priceId });
    } else if (event.event_type === "adjustment.created" || event.event_type === "adjustment.updated") {
      // A full refund counts once Paddle approves it; a chargeback counts unless rejected
      // (chargeback warnings and partial refunds leave the key alone).
      const refund = d.action === "refund" && d.type === "full" && d.status === "approved";
      const chargeback = d.action === "chargeback" && d.status !== "rejected";
      if ((refund || chargeback) && d.transaction_id) await revokeForTransaction(d.transaction_id);
    }
  } catch (err) {
    console.error("[paddle webhook]", event.event_type, err instanceof Error ? err.message : err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
