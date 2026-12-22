"use client";

import { usePrice } from "@/components/PriceProvider";
import { LAUNCH_PRICE_TEXT } from "@/lib/pricing";

/** The price line of now ("$6.99 launch price. One payment." or "$9.99, one payment."), for server pages (/terms). */
export function PriceLineText() {
  return <>{usePrice().line}</>;
}

/** " (launch price $6.99)" while the launch price applies, nothing after. */
export function LaunchPriceNote() {
  return usePrice().kind === "launch" ? <>{` (launch price ${LAUNCH_PRICE_TEXT})`}</> : null;
}
