"use client";

import type { Paddle, PaddleEventData } from "@paddle/paddle-js";
import { useSyncExternalStore } from "react";

/**
 * Paddle.js checkout.
 *
 * Configuration is public by design (Paddle client-side tokens are meant for
 * the browser). Set these in .env.local and in Vercel (see .env.example):
 *   NEXT_PUBLIC_PADDLE_ENV           sandbox | production (default sandbox)
 *   NEXT_PUBLIC_PADDLE_CLIENT_TOKEN  test_... in sandbox, live_... in production
 *   NEXT_PUBLIC_PADDLE_PRICE_ID      pri_...
 *
 * Paddle.js is only fetched when someone shows intent (hover, focus or click
 * on a Buy button), so it never weighs on the first page load.
 */

const ENV = process.env.NEXT_PUBLIC_PADDLE_ENV === "production" ? "production" : "sandbox";
const TOKEN = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN ?? "";
const PRICE_ID = process.env.NEXT_PUBLIC_PADDLE_PRICE_ID ?? "";

export const checkoutConfigured = Boolean(TOKEN && PRICE_ID);

/** Where the free-trial installer lives. Empty until the download is published. */
export const DOWNLOAD_URL = process.env.NEXT_PUBLIC_DOWNLOAD_URL ?? "";

/** Saved by the checkout so /thanks can say where the key was sent. */
export const CHECKOUT_STORAGE_KEY = "kaleo-dock-checkout";

type Status = "idle" | "loading" | "open" | "error" | "unconfigured" | "nodownload";
let status: Status = "idle";
const listeners = new Set<() => void>();
function setStatus(s: Status) {
  status = s;
  listeners.forEach((fn) => fn());
}

/** Checkout state for UI: loading spinners and the "not connected" note. */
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
      sessionStorage.setItem(
        CHECKOUT_STORAGE_KEY,
        JSON.stringify({ email: event.data.customer?.email ?? null, transactionId: event.data.transaction_id }),
      );
    } catch {
      // Storage can be blocked; /thanks has wording that works without it.
    }
  }
  if (event.name === "checkout.closed" && status === "open") setStatus("idle");
}

let paddle: Promise<Paddle | undefined> | null = null;

/** Report that the trial download isn't published yet, so the note can say so. */
export function noteMissingDownload() {
  setStatus("nodownload");
}

/** Start loading Paddle.js. Safe to call many times. */
export function warmCheckout() {
  if (!checkoutConfigured || typeof window === "undefined") return null;
  if (!paddle) {
    const expected = ENV === "sandbox" ? "test_" : "live_";
    if (!TOKEN.startsWith(expected)) {
      console.warn(`[checkout] NEXT_PUBLIC_PADDLE_ENV is "${ENV}" but the client token does not start with "${expected}".`);
    }
    // The Paddle.js loader is its own chunk, fetched on the first hover or focus of a Buy
    // button (round 11): nothing of checkout loads with the page.
    paddle = import("@paddle/paddle-js")
      .then(({ initializePaddle }) => initializePaddle({ environment: ENV, token: TOKEN, eventCallback: onEvent }))
      .catch((err) => {
        console.warn("[checkout] Paddle.js failed to load", err);
        paddle = null;
        return undefined;
      });
  }
  return paddle;
}

/**
 * Open the overlay checkout. Returns false when checkout is not available,
 * so the caller can fall back to its link.
 */
export async function openCheckout(theme: "light" | "dark" = "light"): Promise<boolean> {
  if (!checkoutConfigured) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[checkout] Paddle is not configured. Set NEXT_PUBLIC_PADDLE_CLIENT_TOKEN and NEXT_PUBLIC_PADDLE_PRICE_ID.");
    }
    setStatus("unconfigured");
    return false;
  }
  setStatus("loading");
  const instance = await warmCheckout();
  if (!instance) {
    setStatus("error");
    return false;
  }
  instance.Checkout.open({
    items: [{ priceId: PRICE_ID, quantity: 1 }],
    settings: {
      displayMode: "overlay",
      variant: "one-page",
      theme,
      locale: "en",
      successUrl: `${window.location.origin}/thanks`,
    },
  });
  setStatus("open");
  return true;
}
