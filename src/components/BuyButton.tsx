"use client";

import type { ReactNode } from "react";
import { scrollToEl } from "@/lib/smoothScroll";
import { openCheckout, useCheckoutStatus } from "@/lib/checkout";
import { LAUNCHED } from "@/lib/launch";
import { useSetPrice } from "@/components/PriceProvider";

function showPricing() {
  const el = document.querySelector("#pricing .pricing-panel");
  // Off the home page (legal pages, /thanks): go to pricing there.
  if (!el) {
    // A plain navigation is right here: the home page isn't mounted.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/#pricing");
    return;
  }
  // Centre the panel on screen.
  scrollToEl(el, -Math.max(84, (window.innerHeight - el.getBoundingClientRect().height) / 2));
}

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
        const opened = await openCheckout(t, setPrice);
        if (opened) onOpened?.();
        else showPricing();
      }}
    >
      {children}
    </a>
  );
}

/** Shown near the main Get the app button when checkout can't open. */
export function CheckoutNote({ className = "" }: { className?: string }) {
  const status = useCheckoutStatus();
  // After launch, "unavailable" (the price endpoint didn't answer) is a failure like any other.
  if (status === "unavailable" && !LAUNCHED) {
    return <p className={className}>Checkout opens here at launch.</p>;
  }
  if (status === "unavailable") {
    return <p className={className}>Checkout didn&rsquo;t open. Try again in a minute, or write to support@kaleodock.com.</p>;
  }
  if (status === "error") {
    return <p className={className}>Checkout didn&rsquo;t load. Check your connection or ad blocker, then try again.</p>;
  }
  return null;
}
