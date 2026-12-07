"use client";

import { useSyncExternalStore } from "react";
import { CHECKOUT_SWITCH_ALLOWED, LAUNCHED, LOOPS_FORM_URL } from "./launch";

/**
 * Whether the site is in its launched state (Buy and Download instead of the
 * launch email). LAUNCHED decides, except on previews and local builds, where
 * ?checkout=1 turns the launched state on to test the sandbox checkout.
 * In production CHECKOUT_SWITCH_ALLOWED is the constant false, so this is
 * just LAUNCHED. The server renders the LAUNCHED state; a preview with
 * ?checkout=1 switches after hydration.
 */
function forced() {
  if (!CHECKOUT_SWITCH_ALLOWED) return false;
  try {
    if (new URLSearchParams(window.location.search).get("checkout") === "1") {
      sessionStorage.setItem("kd-checkout", "1");
      return true;
    }
    return sessionStorage.getItem("kd-checkout") === "1";
  } catch {
    return false;
  }
}

const noop = () => () => {};

export function useLaunched(): boolean {
  const force = useSyncExternalStore(noop, CHECKOUT_SWITCH_ALLOWED ? forced : () => false, () => false);
  return LAUNCHED || force;
}

/** The launch email signup shows until launch (and not while a preview forces the checkout on). */
export function useSignupOpen(): boolean {
  return !useLaunched() && Boolean(LOOPS_FORM_URL);
}
