"use client";

import type { CSSProperties } from "react";
import { BuyButton } from "@/components/BuyButton";
import { RefundNote } from "@/components/RefundNote";
import { LaunchSignup } from "@/components/LaunchSignup";
import { PriceChip } from "@/components/PriceChip";
import { useLaunched, useSignupOpen } from "@/lib/useLaunched";
import { usePrice } from "@/components/PriceProvider";
import { BLUR } from "@/lib/paintedBlur";

/*
 * The closing band (round 14, Figma 125:1239 / 128:1664, Legal 235:693): the
 * last call to action on every page, on the Night glass painting, at the top of
 * the dark footer base.
 *
 * Round 24 (owner): "Make Windows yours." Pre-launch with the launch email form (the
 * same LaunchSignup as the hero and Pricing, source "footer", so the nav's "Get the
 * launch email" button finds it off the home page). Without a Loops URL the form
 * can't show, so the band stays out and only the footer remains. After launch (Figma
 * 283:47123): the Refund note beside Get the app.
 *
 * Phones get the tall crop of the painting with 150 px of sky on top, so the
 * glass ball shows above the words.
 */

const art = {
  "--cband-blur": `url("${BLUR.band}")`,
  "--cband-blur-phone": `url("${BLUR.bandPhone}")`,
} as CSSProperties;

export function ClosingBand({ className = "" }: { className?: string }) {
  const LAUNCHED = useLaunched();
  const signupOpen = useSignupOpen();
  const PRICE_LINE = usePrice().line;
  if (!LAUNCHED && !signupOpen) return null;
  return (
    <section aria-labelledby="closing-band-title" className={`cband-wrap ${className}`} data-band="dark" data-capture-hide>
      <div className="cband" style={art}>
        {/* Decorative: the art directed WebP exports, over their blur placeholders (the band's background). */}
        <picture className="cband-art">
          <source media="(max-width: 767px)" srcSet="/painted/band/night-glass-phone.webp" width={358} height={400} />
          <img src="/painted/band/night-glass-wide.webp" alt="" width={1376} height={210} loading="lazy" decoding="async" draggable={false} />
        </picture>

        <div className="cband-copy">
          <h2 id="closing-band-title" className="cband-title">
            Make Windows <br className="cband-br" />
            yours.
          </h2>
          <p className="cband-sub">
            {LAUNCHED ? (
              <>
                Every feature, no account. {PRICE_LINE}
              </>
            ) : (
              PRICE_LINE
            )}
            {!LAUNCHED && <span className="cband-sub-phone"> One email, no spam.</span>}
          </p>
        </div>

        {LAUNCHED ? (
          <div className="cband-actions">
            <RefundNote className="cband-refund" />
            <BuyButton theme="dark" className="cband-btn cband-btn-buy t-button">
              Get the app <PriceChip className="cband-chip" />
            </BuyButton>
          </div>
        ) : (
          <LaunchSignup source="footer" surface="footer" className="cband-form" />
        )}
      </div>
    </section>
  );
}
