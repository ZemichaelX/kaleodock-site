import "server-only";
import { priceState, type PriceState } from "@/lib/pricing";

/** The price that applies right now: the one source for the page and the checkout. */
export function currentPrice(): PriceState {
  return priceState();
}
