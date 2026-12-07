"use client";

import type { Paddle, PaddleEventData } from "@paddle/paddle-js";
import { useSyncExternalStore } from "react";
import { CHECKOUT_SWITCH_ALLOWED } from "./launch";
import { paddle as config } from "./paddle";
import type { PriceState } from "./pricing";

/**
 * Paddle.js overlay checkout (checkout round).
 *
 * Nothing of Paddle loads with the page: on the first Buy click the server says
 * which price applies right now (/api/checkout/price, the same function that
 * prices the page), then Paddle.js is fetched and the overlay opens with that
 * price. The account (live or sandbox) and its public token come from
 * src/lib/paddle.ts.
 */

/** Where the free-trial installer lives. Empty until the download is published. */
export const DOWNLOAD_URL = process.env.NEXT_PUBLIC_DOWNLOAD_URL ?? "";

/** Saved by the checkout so /thanks can say where the key was sent. */
export const CHECKOUT_STORAGE_KEY = "kaleo-dock-checkout";

type Status = "idle" | "loading" | "open" | "error" | "unavailable" | "nodownload";
let status: Status = "idle";
const listeners = new Set<() => void>();
function setStatus(s: Status) {
  status = s;
  listeners.forEach((fn) => fn());
}

/** Checkout state for UI: the busy cursor and the note under the Buy button. */
export function useCheckoutStatus(): Status {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => status,
    () => "idle" as Status,
  );
}

function onEvent(event: PaddleEventData) {
  if (event.name === "checkout.completed" && event.data) {
    try {
      sessionStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify({ email: event.data.customer?.email ?? null }));
    } catch {
      // Storage can be blocked; /thanks has wording that works without it.
    }
  }
  if (event.name === "checkout.closed" && status === "open") setStatus("idle");
}

/** Report that the trial download isn't published yet, so the note can say so. */
export function noteMissingDownload() {
  setStatus("nodownload");
}

let loading: Promise<Paddle | undefined> | null = null;

/** Paddle.js, fetched once, on the first Buy click. */
function loadPaddle() {
  if (!loading) {
    loading = import("@paddle/paddle-js")
      .then(({ initializePaddle }) => initializePaddle({ environment: config.environment, token: config.token, eventCallback: onEvent }))
      .catch(() => {
        loading = null;
        return undefined;
      });
  }
  return loading;
}

type Quote = { price: PriceState; priceId: string };

/** The price that applies now, from the server. Null when checkout isn't open here (production before launch). */
async function quote(): Promise<Quote | null> {
  const res = await fetch("/api/checkout/price", { cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as Quote;
}

/**
 * Open the overlay checkout at the price the server names. `onPrice` gets that
 * price first, so the page shows exactly what Paddle charges. Returns false when
 * checkout can't open, so the caller can fall back to its link.
 */
export async function openCheckout(theme: "light" | "dark", onPrice?: (p: PriceState) => void): Promise<boolean> {
  if (status === "loading") return true;
  setStatus("loading");
  try {
    const [q, instance] = await Promise.all([quote(), loadPaddle()]);
    if (!q) {
      setStatus("unavailable");
      return false;
    }
    onPrice?.(q.price);
    if (!instance) {
      setStatus("error");
      return false;
    }
    const thanks = new URL("/thanks", window.location.origin);
    if (CHECKOUT_SWITCH_ALLOWED && new URLSearchParams(window.location.search).get("checkout") === "1") thanks.searchParams.set("checkout", "1");
    instance.Checkout.open({
      items: [{ priceId: q.priceId, quantity: 1 }],
      settings: { displayMode: "overlay", variant: "one-page", theme, locale: "en", successUrl: thanks.toString() },
    });
    setStatus("open");
    return true;
  } catch {
    setStatus("error");
    return false;
  }
}
