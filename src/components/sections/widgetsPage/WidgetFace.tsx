"use client";

import { Hourglass16Regular } from "@fluentui/react-icons";
import { memo, type CSSProperties } from "react";
import { MiniBody, MiniIcon } from "@/components/sections/CatalogMini";
import { tintStyle } from "@/components/sections/wall/WallCard";
import { FIG } from "@/components/widgets/mini/fig";
import { PreviewLive, type Z } from "@/components/widgets/mini/parts";
import type { CatalogSize, CatalogWidget } from "@/lib/widgetCatalog";

const Z_OF: Record<CatalogSize, Z> = { S: "s", M: "m", L: "l" };

/**
 * A widget's face at a size: the header (16px icon or logo, a 12px label, at
 * most one chip on the right), then the body. The S card uses the short
 * title; Figma faces can name their source instead (a repo, a team).
 */
export function WidgetFace({ w, size, live = false }: { w: CatalogWidget; size: CatalogSize; live?: boolean }) {
  const z = Z_OF[size];
  const fig = FIG[w.name];
  const head = fig?.head ? (typeof fig.head === "function" ? fig.head(z) : fig.head) : size === "S" && w.short ? w.short : w.name;
  const chip = fig?.chip?.(z);
  return (
    <>
      <span className="wpg-head">
        <MiniIcon name={w.name} className="wpg-icon h-4 w-4 shrink-0" />
        <span className="wpg-name t-label">{head}</span>
        {chip && <span className="ml-auto flex shrink-0 items-center">{chip}</span>}
      </span>
      <span className="wpg-body" aria-hidden={live ? undefined : true}>
        <PreviewLive.Provider value={live}>
          <MiniBody name={w.name} z={z} />
        </PreviewLive.Provider>
      </span>
    </>
  );
}

/** The glass "Coming soon" pill: 10px under its card. */
export function SoonPill({ className = "" }: { className?: string }) {
  return (
    <span className={`wpg-pill t-label ${className}`}>
      <Hourglass16Regular aria-hidden />
      Coming soon
    </span>
  );
}

/**
 * One widget on a desk: the card (a button that opens the detail), its
 * Coming soon pill, and on hover the Figma toolbar (Details).
 */
export const WidgetTile = memo(function WidgetTile({
  w,
  size,
  area,
  onOpen,
}: {
  w: CatalogWidget;
  size: CatalogSize;
  /** Grid areas per column count, as CSS custom properties. */
  area: CSSProperties;
  onOpen: (w: CatalogWidget, el: HTMLElement) => void;
}) {
  return (
    <div className="wpg-item" style={area} data-size={size}>
      <button
        type="button"
        className="wpg-card"
        data-size={size}
        data-widget={w.name}
        style={tintStyle(w)}
        aria-label={`${w.name}${w.launch ? ", at launch" : ", coming soon"}. Show details`}
        onClick={(e) => onOpen(w, e.currentTarget)}
      >
        <WidgetFace w={w} size={size} />
        <span className="wpg-tools t-label" aria-hidden>
          Details
        </span>
      </button>
      {!w.launch && <SoonPill className="wpg-soon" />}
    </div>
  );
});
