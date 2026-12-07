import { NextResponse } from "next/server";
import { LAUNCHED } from "@/lib/launch";
import { IS_PRODUCTION, priceIdFor } from "@/lib/paddle";
import { currentPrice } from "@/lib/server/price";

/**
 * The price that applies right now and its Paddle price ID, for the checkout.
 * The same function prices the page (src/lib/server/price.ts). In production it
 * answers only once LAUNCHED is true; previews answer always (sandbox).
 */
export const dynamic = "force-dynamic";

export function GET() {
  if (IS_PRODUCTION && !LAUNCHED) return NextResponse.json({ error: "not_launched" }, { status: 404 });
  const price = currentPrice();
  return NextResponse.json({ price, priceId: priceIdFor(price.kind) }, { headers: { "Cache-Control": "no-store" } });
}
