"use client";

import { Hourglass16Regular } from "@fluentui/react-icons";
import { memo, type CSSProperties } from "react";
import { MiniBody, MiniIcon } from "@/components/sections/CatalogMini";
import { tintStyle } from "@/components/sections/wall/WallCard";
import { STAND_INS } from "@/components/widgets/detail/standIns";
import { FrameFace, hasFace } from "@/components/widgets/frame/FrameFace";
import { HostProvider } from "@/components/widgets/frame/WidgetFrame";
import { figFor } from "@/components/widgets/mini/fig15";
import { PreviewLive, type Z } from "@/components/widgets/mini/parts";
import type { CatalogSize, CatalogWidget } from "@/lib/widgetCatalog";

const Z_OF: Record<CatalogSize, Z> = { S: "s", M: "m", L: "l" };

/**
 * The coming-soon chip in a card's header (Figma round 15): an hourglass and
 * "Coming soon" on M and L, just "Soon" on S.
 */
export function SoonChip({ size }: { size: CatalogSize }) {
  return size === "S" ? (
    <span className="fg-chip t-label wpg-soon-chip">Soon</span>
  ) : (
    <span className="fg-chip t-label wpg-soon-chip">
      <Hourglass16Regular aria-hidden />
      Coming soon
    </span>
  );
}

/**
 * A widget's face at a size, in one header style for every card: a 16px
 * icon or logo, a 12px title (the short Figma title on S; a Figma face can
 * name its source instead, a repo or a team), and at most one chip on the
 * right. On a coming-soon widget that chip is the Soon chip. Then the body.
 */
export function WidgetFace({ w, size, live = false }: { w: CatalogWidget; size: CatalogSize; live?: boolean }) {
  // Round 16: a widget migrated to the shared WidgetFrame draws its own header, body and footer.
  if (hasFace(w.name)) return <FrameFace name={w.name} size={size} soon={!w.launch} live={live} />;
  // Round 16, detail view: a stand-in on the frame for a board widget not migrated yet (Volume, Now playing, Battery).
  const stand = STAND_INS[w.name];
  if (stand)
    return (
      <HostProvider value={{ name: w.name, soon: !w.launch, live }}>
        <stand.View size={size} />
      </HostProvider>
    );
  return <LegacyFace w={w} size={size} live={live} />;
}

/** The older face (mini/*): the header here, the body from the catalogue preview. */
function LegacyFace({ w, size, live }: { w: CatalogWidget; size: CatalogSize; live: boolean }) {
  const z = Z_OF[size];
  const fig = figFor(w.name, z);
  const figHead = fig?.head === undefined ? undefined : typeof fig.head === "function" ? fig.head(z) : fig.head;
  const head = figHead ?? (size === "S" && w.short ? w.short : w.name);
  const own = fig?.chip?.(z);
  const chip = w.launch ? own : (
    <>
      {fig?.keepChip && size !== "S" && own}
      <SoonChip size={size} />
    </>
  );
  return (
    <>
      <span className="wpg-head">
        <MiniIcon name={w.name} z={z} className="wpg-icon h-4 w-4 shrink-0" />
        {head && <span className="wpg-name t-label">{head}</span>}
        {chip && <span className="ml-auto flex shrink-0 items-center gap-1.5">{chip}</span>}
      </span>
      <span className="wpg-body" aria-hidden={live ? undefined : true}>
        <PreviewLive.Provider value={live}>
          <MiniBody name={w.name} z={z} />
        </PreviewLive.Provider>
      </span>
    </>
  );
}

/**
 * One widget on a desk: the card (a button that opens the detail) and, on
 * hover, the Figma toolbar (Details).
 */
export const WidgetTile = memo(function WidgetTile({
  w,
  size,
  area,
  onOpen,
}: {
  w: CatalogWidget;
  size: CatalogSize;
  /** Grid areas per column count, as CSS custom properties (and --dN: none where the card sits out). */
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
    </div>
  );
});
