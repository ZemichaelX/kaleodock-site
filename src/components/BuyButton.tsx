"use client";

import type { ReactNode } from "react";
import { scrollToEl } from "@/lib/smoothScroll";
import { DOWNLOAD_URL, noteMissingDownload, openCheckout, useCheckoutStatus } from "@/lib/checkout";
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
  theme?: "light" | "dark";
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
        const opened = await openCheckout(theme, setPrice);
        if (opened) onOpened?.();
        else showPricing();
      }}
    >
      {children}
    </a>
  );
}

/**
 * Downloads the 7-day free trial. Until NEXT_PUBLIC_DOWNLOAD_URL is set it
 * scrolls to Pricing, where a note says the download isn't live yet.
 */
export function TrialButton({ className = "", children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <a
      href={DOWNLOAD_URL || "/#pricing"}
      data-own-click
      className={className}
      onClick={(e) => {
        onClick?.();
        if (DOWNLOAD_URL) return;
        e.preventDefault();
        noteMissingDownload();
        showPricing();
      }}
    >
      {children}
    </a>
  );
}

/** Shown near the main Buy button when checkout or the download can't open. */
export function CheckoutNote({ className = "" }: { className?: string }) {
  const status = useCheckoutStatus();
  if (status === "unavailable") {
    return <p className={className}>Checkout opens here at launch.</p>;
  }
  if (status === "nodownload") {
    return <p className={className}>The free trial download goes live at launch.</p>;
  }
  if (status === "error") {
    return <p className={className}>Checkout didn&rsquo;t load. Check your connection or ad blocker, then try again.</p>;
  }
  return null;
}
