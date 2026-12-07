import "server-only";
import { LAUNCH_DATE } from "@/lib/launch";
import { priceState, type PriceState } from "@/lib/pricing";

/** The price that applies right now: the one source for the page and the checkout. */
export function currentPrice(now = new Date()): PriceState {
  return priceState(now, LAUNCH_DATE);
}
