"use client";

import type { ReactNode } from "react";
import { openCheckout, useCheckoutStatus, warmCheckout } from "@/lib/checkout";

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
  const busy = status === "loading";
  return (
    <a
      href="#pricing"
      aria-busy={busy || undefined}
      className={`${className} ${busy ? "cursor-progress" : ""}`}
      onPointerEnter={() => warmCheckout()}
      onFocus={() => warmCheckout()}
      onClick={async (e) => {
        e.preventDefault();
        const opened = await openCheckout(theme);
        if (opened) onOpened?.();
        else document.querySelector("#pricing .pricing-panel")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }}
    >
      {children}
    </a>
  );
}

/** Shown near the main Buy button when checkout can't open. */
export function CheckoutNote({ className = "" }: { className?: string }) {
  const status = useCheckoutStatus();
  if (status === "unconfigured") {
    return <p className={className}>Checkout isn&rsquo;t connected yet. It opens here once Paddle is set up.</p>;
  }
  if (status === "error") {
    return <p className={className}>Checkout didn&rsquo;t load. Check your connection or ad blocker, then try again.</p>;
  }
  return null;
}
