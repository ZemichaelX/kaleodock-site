"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { LAUNCH_STATE, priceAt, priceSwitchAtMs, type PriceState } from "@/lib/pricing";

/**
 * The current price, as the server computed it (src/lib/server/price.ts), for
 * every price on the page. The checkout asks the server again at the moment of
 * the click (/api/checkout/price) and updates this, so the price on screen is
 * always the one Paddle charges.
 */

type Ctx = { price: PriceState; setPrice: (p: PriceState) => void };
const PriceContext = createContext<Ctx>({ price: LAUNCH_STATE, setPrice: () => {} });

export function PriceProvider({ initial, children }: { initial: PriceState; children: ReactNode }) {
  const [price, setPrice] = useState(initial);
  // Launch check (owner): the regular price starts on its own 14 days after LAUNCH_AT. A page built
  // or cached before that moment shows the price of now as soon as it loads, and a page left open
  // across it switches then (same function as the server: src/lib/pricing.ts). The checkout still
  // asks the server at the click.
  useEffect(() => {
    const sync = () => setPrice((p) => (priceAt(Date.now()).kind === p.kind ? p : priceAt(Date.now())));
    const first = window.setTimeout(sync, 0);
    const at = priceSwitchAtMs();
    const wait = at === null ? -1 : at - Date.now();
    // setTimeout holds up to about 24.8 days; a page open longer than that reloads anyway.
    const later = wait > 0 && wait < 2_000_000_000 ? window.setTimeout(sync, wait + 1000) : 0;
    return () => {
      window.clearTimeout(first);
      if (later) window.clearTimeout(later);
    };
  }, []);
  return <PriceContext.Provider value={{ price, setPrice }}>{children}</PriceContext.Provider>;
}

export function usePrice(): PriceState {
  return useContext(PriceContext).price;
}

export function useSetPrice() {
  return useContext(PriceContext).setPrice;
}
