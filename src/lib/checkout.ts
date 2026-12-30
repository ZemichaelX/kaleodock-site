"use client";

import type { Paddle, PaddleEventData } from "@paddle/paddle-js";
import { useSyncExternalStore } from "react";
import { count, placeNow, triedNow, visitForOrder } from "./count";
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

/** Where the installer lives (NEXT_PUBLIC_DOWNLOAD_URL). Empty until the download is published. */
export const DOWNLOAD_URL = process.env.NEXT_PUBLIC_DOWNLOAD_URL ?? "";

/** Saved by the checkout so /thanks can say where the key was sent. */
export const CHECKOUT_STORAGE_KEY = "kaleo-dock-checkout";

/** "link-error": a payment link's checkout didn't load; there is no button to try again. */
type Status = "idle" | "loading" | "open" | "error" | "unavailable" | "link-error";

/**
 * Launch rehearsal (23 Dec): with Paddle not answering (a hung script or price request), the click
 * never settled and every Buy button stayed busy with no word. After this long it counts as
 * "didn't load"; a later click tries again (and works once Paddle answers).
 */
const GIVE_UP_MS = 12_000;
let status: Status = "idle";
const listeners = new Set<() => void>();
function setStatus(s: Status) {
  status = s;
  listeners.forEach((fn) => fn());
}

/** Clears a failed checkout's note (its Close button). */
export function dismissCheckoutNote() {
  if (status === "error" || status === "unavailable" || status === "link-error") setStatus("idle");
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

/**
 * Round 24: /thanks for a purchase, by its transaction ID (it starts the download and asks
 * the server for the key). Previews keep the ?checkout=1 switch on.
 */
export function thanksUrl(transactionId: string | null | undefined) {
  const url = new URL("/thanks", window.location.origin);
  if (transactionId) url.searchParams.set("txn", transactionId);
  if (CHECKOUT_SWITCH_ALLOWED && (new URLSearchParams(window.location.search).get("checkout") === "1" || safeSession("kd-checkout") === "1")) url.searchParams.set("checkout", "1");
  return url.toString();
}

function safeSession(k: string) {
  try {
    return sessionStorage.getItem(k);
  } catch {
    return null;
  }
}

function onEvent(event: PaddleEventData) {
  if (event.name === "checkout.completed" && event.data) {
    try {
      sessionStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify({ email: event.data.customer?.email ?? null }));
    } catch {
      // Storage can be blocked; /thanks has wording that works without it.
    }
    // Round 24 (owner): straight to /thanks with the transaction, where the download starts.
    window.location.assign(thanksUrl(event.data.transaction_id));
  }
  if (event.name === "checkout.closed" && status === "open") setStatus("idle");
}

/** Paddle.js v2 (Paddle Billing), the file @paddle/paddle-js's own loader adds. */
const PADDLE_SRC = "https://cdn.paddle.com/paddle/v2/paddle.js";

let loading: Promise<Paddle | undefined> | null = null;
/** How many times the script was asked for: a retry gets its own address, or Chromium joins the hung request. */
let tries = 0;
/** Paddle.js loaded and set up (then a timeout elsewhere, the price, doesn't load it again). */
let ready = false;

/**
 * KD-120: Paddle's own loader (initializePaddle) keeps its first promise and adds the script only
 * once, so after one failed or hung load no click could open the checkout until a reload. We load
 * the script ourselves: each try drops any earlier tag (failed or still hanging), adds a new one and
 * initializes what it defines. A failed try is forgotten at once, a hung one when the click gives up.
 */
function injectPaddle(): Promise<Paddle | undefined> {
  return new Promise((resolve) => {
    document.querySelectorAll(`script[src^="${PADDLE_SRC}"]`).forEach((old) => old.remove());
    const tag = document.createElement("script");
    tries += 1;
    tag.src = tries === 1 ? PADDLE_SRC : `${PADDLE_SRC}?try=${tries}`;
    tag.async = true;
    tag.onload = () => {
      const w = window as unknown as { PaddleBillingV1?: Paddle; Paddle?: Paddle };
      resolve(w.PaddleBillingV1 ?? w.Paddle);
    };
    tag.onerror = () => {
      tag.remove();
      resolve(undefined);
    };
    (document.head || document.body).appendChild(tag);
  });
}

function setUp(instance: Paddle) {
  if (config.environment) instance.Environment.set(config.environment);
  const options = { token: config.token, eventCallback: onEvent };
  if (instance.Initialized) instance.Update(options);
  else instance.Initialize(options);
}

/** Paddle.js, fetched on the first Buy click, and again on a later click if that try failed or hung. */
function loadPaddle() {
  if (!loading) {
    const mine = injectPaddle()
      .then((instance) => {
        if (!instance) throw new Error("Paddle.js did not load");
        setUp(instance);
        ready = true;
        return instance;
      })
      .catch(() => {
        if (loading === mine) loading = null;
        return undefined;
      });
    loading = mine;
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
    let timer = 0;
    const got = await Promise.race([
      Promise.all([quote(), loadPaddle()]),
      new Promise<"timeout">((resolve) => {
        timer = window.setTimeout(() => resolve("timeout"), GIVE_UP_MS);
      }),
    ]);
    window.clearTimeout(timer);
    if (got === "timeout") {
      // A hung script is dropped, so the next click loads Paddle.js afresh (KD-120).
      if (!ready) loading = null;
      setStatus("error");
      count("Checkout Failed", { reason: "timeout" });
      return false;
    }
    const [q, instance] = got;
    if (!q) {
      setStatus("unavailable");
      count("Checkout Failed", { reason: "closed" });
      return false;
    }
    onPrice?.(q.price);
    if (!instance) {
      setStatus("error");
      count("Checkout Failed", { reason: "blocked" });
      return false;
    }
    // No successUrl: checkout.completed (onEvent) goes to /thanks with the transaction ID.
    // The visit's random number goes with the order, so the sale can be counted with the visit that
    // led to it (the webhook); without counting, or with Do Not Track, nothing goes.
    const visit = visitForOrder();
    instance.Checkout.open({
      items: [{ priceId: q.priceId, quantity: 1 }],
      ...(visit ? { customData: { visit } } : {}),
      settings: { displayMode: "overlay", variant: "one-page", theme, locale: "en" },
    });
    setStatus("open");
    count("Checkout Opened", { place: placeNow(), tried_scene: triedNow() });
    return true;
  } catch {
    setStatus("error");
    count("Checkout Failed", { reason: "blocked" });
    return false;
  }
}

/** The transaction a Paddle payment link is for (kaleodock.com/?_ptxn=txn_...), or null. */
export function paymentLinkTransaction(search: string): string | null {
  const id = new URLSearchParams(search).get("_ptxn");
  return id && /^txn_[a-z0-9]{26}$/.test(id) ? id : null;
}

/**
 * A payment link made in Paddle's dashboard leads to the default payment link (the home page) with
 * the transaction's ID. Paddle.js isn't on the page until someone clicks Buy, so the link opened
 * nothing. The transaction has its price already, so no price is asked for, and it works before
 * launch too: only Paddle's dashboard makes these links. Paid, it goes to /thanks like any purchase.
 */
export async function openPaymentLink(transactionId: string): Promise<boolean> {
  if (status === "loading" || status === "open") return true;
  setStatus("loading");
  let timer = 0;
  try {
    const instance = await Promise.race([
      loadPaddle(),
      new Promise<undefined>((resolve) => {
        timer = window.setTimeout(() => resolve(undefined), GIVE_UP_MS);
      }),
    ]);
    if (!instance) {
      if (!ready) loading = null;
      setStatus("link-error");
      return false;
    }
    instance.Checkout.open({ transactionId, settings: { displayMode: "overlay", variant: "one-page", theme: "light", locale: "en" } });
    setStatus("open");
    return true;
  } catch {
    setStatus("link-error");
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}
