"use client";

import { KitAlertCircle16 } from "@/components/icons/kitset/KitAlertCircle16";
import { KitClose16 } from "@/components/icons/kitset/KitClose16";
import type { ReactNode } from "react";
import { dismissCheckoutNote, openCheckout, useCheckoutStatus } from "@/lib/checkout";
import { LAUNCHED } from "@/lib/launch";
import { useSetPrice } from "@/components/PriceProvider";

/**
 * Opens the Paddle overlay checkout. Without JavaScript, or before Paddle is
 * configured, it stays a plain link to the pricing section.
 */
export function BuyButton({
  className = "",
  theme = "light",
  children,
  onOpened,
}: {
  className?: string;
  /** The checkout's theme; "surface": the tone the button sits on (its nearest data-tone), read at the click. */
  theme?: "light" | "dark" | "surface";
  children: ReactNode;
  onOpened?: () => void;
}) {
  const status = useCheckoutStatus();
  const setPrice = useSetPrice();
  const busy = status === "loading";
  return (
    // A plain link is the no-JS fallback; with JS the click opens Paddle.
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a
      href="/#pricing"
      data-own-click
      aria-busy={busy || undefined}
      className={`${className} ${busy ? "cursor-progress" : ""}`}
      onClick={async (e) => {
        e.preventDefault();
        const t = theme === "surface" ? (e.currentTarget.closest<HTMLElement>("[data-tone]")?.dataset.tone === "dark" ? "dark" : "light") : theme;
        // Round 1S (buyer round): a slow line shows the spinner while Paddle loads, and a try that
        // fails keeps the visitor where they are; CheckoutNotice says what happened (home too).
        const opened = await openCheckout(t, setPrice);
        if (opened) onOpened?.();
      }}
    >
      {busy && <span className="buy-spin" aria-hidden />}
      {children}
    </a>
  );
}

/** What to say when checkout can't open, or null. */
function checkoutMessage(status: ReturnType<typeof useCheckoutStatus>): string | null {
  // After launch, "unavailable" (the price endpoint didn't answer) is a failure like any other.
  if (status === "unavailable" && !LAUNCHED) return "Checkout opens here at launch.";
  if (status === "unavailable") return "Checkout didn\u2019t open. Try again in a minute, or write to support@kaleodock.com.";
  if (status === "error") return "Checkout didn\u2019t load. Check your connection or ad blocker, then try again.";
  if (status === "link-error") return "Your payment link didn\u2019t load. Check your connection or ad blocker, then reload this page.";
  return null;
}

/** Shown near the main Get the app button (home page, Pricing) when checkout can't open. */
export function CheckoutNote({ className = "" }: { className?: string }) {
  const msg = checkoutMessage(useCheckoutStatus());
  return msg ? <p className={className}>{msg}</p> : null;
}

/**
 * Every page but the home page (PageShell): the same words, at the bottom of the screen, when a
 * Buy button's checkout can't open (launch rehearsal, 23 Dec). Gone with Close or the next try.
 */
export function CheckoutNotice() {
  const msg = checkoutMessage(useCheckoutStatus());
  if (!msg) return null;
  return (
    <div className="checkout-notice t-small" role="status">
      <KitAlertCircle16 aria-hidden className="checkout-notice-icon" />
      <p>{msg}</p>
      <button type="button" className="checkout-notice-close" aria-label="Close" onClick={dismissCheckoutNote}>
        <KitClose16 aria-hidden />
      </button>
    </div>
  );
}
