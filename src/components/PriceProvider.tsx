"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { PRICE_LINE, LAUNCH_PRICE_TEXT, type PriceState } from "@/lib/pricing";

/**
 * The current price, as the server computed it (src/lib/server/price.ts), for
 * every price on the page. The checkout asks the server again at the moment of
 * the click (/api/checkout/price) and updates this, so the price on screen is
 * always the one Paddle charges.
 */
const PRELAUNCH: PriceState = { phase: "prelaunch", kind: "launch", amountText: LAUNCH_PRICE_TEXT, chipLabel: "Launch price", line: PRICE_LINE, launchUntil: null };

type Ctx = { price: PriceState; setPrice: (p: PriceState) => void };
const PriceContext = createContext<Ctx>({ price: PRELAUNCH, setPrice: () => {} });

export function PriceProvider({ initial, children }: { initial: PriceState; children: ReactNode }) {
  const [price, setPrice] = useState(initial);
  return <PriceContext.Provider value={{ price, setPrice }}>{children}</PriceContext.Provider>;
}

export function usePrice(): PriceState {
  return useContext(PriceContext).price;
}

export function useSetPrice() {
  return useContext(PriceContext).setPrice;
}
