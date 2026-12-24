"use client";

import { KitDownload16 } from "@/components/icons/kitset/KitDownload16";
import Link from "next/link";
import { BuyButton } from "@/components/BuyButton";
import { RefundNote } from "@/components/RefundNote";
import { usePrice } from "@/components/PriceProvider";
import { TRIAL_LINE } from "@/lib/pricing";

/**
 * Round 31 (owner, Figma "Trial actions" 687:62648): the two ways in after launch.
 *
 * - Download free (primary, Figma "Download button" 687:62569): the page's accent pair, to
 *   /download, which starts the installer and the 7-day trial. The trial line under it.
 * - Buy, $6.99 (secondary, Figma "Buy button" 121:11): the soft well with a hairline, opens
 *   the Paddle checkout. The Refund note under it.
 *
 * Layouts (Figma's): "row" side by side (heroes and bands), "stack" one above the other at full
 * width (phones and cards), "auto" a stack below 768 and a row from 768. The nav has its own
 * (NavTrialActions). Before launch the launch email takes their place (LaunchSignup,
 * LaunchButton). The amount comes from the price source; PRICE_LINE is untouched.
 */
export function TrialActions({
  layout = "auto",
  theme = "surface",
  className = "",
}: {
  layout?: "row" | "stack" | "auto";
  /** The checkout's theme (BuyButton). */
  theme?: "light" | "dark" | "surface";
  /** Sets the captions' ink (--refund-ink), e.g. hi-refund, lw-refund, cband-refund. */
  className?: string;
}) {
  const price = usePrice();
  return (
    <div className={`ta ${className}`} data-layout={layout}>
      <div className="ta-col">
        <Link href="/download" className="btn-primary t-button ta-btn">
          <KitDownload16 aria-hidden />
          Download free
        </Link>
        <p className="refund-note ta-cap t-small">{TRIAL_LINE}</p>
      </div>
      <div className="ta-col">
        <BuyButton theme={theme} className="lw-site-btn t-button ta-btn">
          Buy, {price.amountText}
        </BuyButton>
        <RefundNote />
        {/* KD-154: the checkout is Paddle's script; without JavaScript Buy can't open it. */}
        <noscript>
          <p className="refund-note ta-cap t-small">Buy needs JavaScript. Download free works without it.</p>
        </noscript>
      </div>
    </div>
  );
}

/**
 * The nav's pair (Figma Trial actions "Nav" and "Phone nav"): from 768 the Refund note (S),
 * Buy and Download free at 36 px; on phones Download free alone, Buy in the menu sheet.
 */
export function NavTrialActions({ buy = true, download = true }: { buy?: boolean; download?: boolean }) {
  const price = usePrice();
  return (
    <span className="topnav-act ml-auto flex shrink-0 items-center gap-2 justify-self-end lg:ml-0">
      {buy && (
        <>
          <RefundNote size="S" className="nav-refund mr-1 max-md:hidden lg:max-xl:hidden" />
          <BuyButton theme="surface" className={`lw-site-btn t-button ta-btn is-s ${download ? "max-md:hidden" : ""}`}>
            Buy, {price.amountText}
          </BuyButton>
        </>
      )}
      {download && (
        <Link href="/download" className="btn-primary t-button ta-btn is-s">
          <KitDownload16 aria-hidden />
          Download free
        </Link>
      )}
    </span>
  );
}
