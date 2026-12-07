"use client";

import { PreviewLive } from "@/components/widgets/mini/parts";
import { memo, type CSSProperties } from "react";
import { MiniBody, MiniIcon } from "@/components/sections/CatalogMini";
import type { CatalogSize, CatalogWidget } from "@/lib/widgetCatalog";

/** Text colour on a brand tint: the darker of our two inks when the tint is light. */
export function inkOn(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return l > 0.28 ? "#1B1F1D" : "#F6F2EA";
}

/** The brand colour a widget keeps (GitHub greens, Claude terracotta...), as accent overrides. */
export function tintStyle(w: CatalogWidget): CSSProperties | undefined {
  return w.tint ? ({ "--accent": w.tint, "--accent-ink": inkOn(w.tint) } as CSSProperties) : undefined;
}

/** "Coming soon": a clear chip on a card at full opacity (nothing on a Coming soon card is greyed out). */
export const SOON_CHIP = "wcard-soon shrink-0 whitespace-nowrap rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold leading-[14px]";

/** The wall's card classes per size (wcard-s, wcard-m, wcard-w in globals.css). */
export const SIZE_CLASS: Record<CatalogSize, "s" | "m" | "w"> = { S: "s", M: "m", L: "w" };

/** A preview's face: title row and the widget's body at a size. No interaction of its own. */
export function PreviewFace({ w, size = w.size, tag = true, live = false }: { w: CatalogWidget; size?: CatalogSize; tag?: boolean; live?: boolean }) {
  const shape = SIZE_CLASS[size];
  return (
    <span className="wcard-face">
      <span className="wcard-head">
        <MiniIcon name={w.name} className="wcard-icon h-4 w-4 shrink-0" />
        <span className="wcard-name">{shape === "s" && w.short ? w.short : w.name}</span>
        {!w.launch && tag && shape !== "s" && <span className={`${SOON_CHIP} ml-auto`}>Coming soon</span>}
      </span>
      <span className={`wcard-body ${shape === "w" ? "items-stretch" : "items-center"}`} aria-hidden={live ? undefined : true}>
        {/* In the panel's large view the preview's switches really switch. */}
        <PreviewLive.Provider value={live}>
          <MiniBody name={w.name} z={shape} />
        </PreviewLive.Provider>
      </span>
      {!w.launch && tag && shape === "s" && <span className={`${SOON_CHIP} wcard-soon-foot`}>Coming soon</span>}
    </span>
  );
}

/**
 * One widget on the wall or in the /widgets grid, at its real shape: a
 * button that opens the widget large. Solid glass fill, no backdrop blur.
 */
export const WallCard = memo(function WallCard({ w, onOpen, ghost = false }: { w: CatalogWidget; onOpen?: (w: CatalogWidget, el: HTMLElement) => void; ghost?: boolean }) {
  return (
    <button
      type="button"
      className={`wcard wcard-${SIZE_CLASS[w.size]} ${w.launch ? "" : "is-soon"}`}
      style={tintStyle(w)}
      data-widget={w.name}
      tabIndex={ghost ? -1 : undefined}
      aria-label={`${w.name}${w.launch ? "" : ", coming soon"}. Open it large`}
      onClick={onOpen ? (e) => onOpen(w, e.currentTarget) : undefined}
    >
      <PreviewFace w={w} />
    </button>
  );
});
