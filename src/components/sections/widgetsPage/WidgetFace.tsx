"use client";

import { IN_THE_APP } from "@/lib/launch";
import { memo, type CSSProperties } from "react";
import { tintStyle } from "@/lib/widgetTint";
import { FrameFace, hasFace } from "@/components/widgets/frame/FrameFace";
import type { CatalogSize, CatalogWidget } from "@/lib/widgetCatalog";

/**
 * A catalogue widget's face at a size. Since round 16 every widget is drawn on
 * the shared WidgetFrame (frame/faces): header, body and footer come from the
 * frame, and the frame adds the Coming soon chip.
 */
export function WidgetFace({ w, size, live = false }: { w: CatalogWidget; size: CatalogSize; live?: boolean }) {
  if (!hasFace(w.name)) return null;
  return <FrameFace name={w.name} size={size} soon={!w.launch} live={live} />;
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
        onClick={(e) => onOpen(w, e.currentTarget)}
      >
        {/* The name is this line, not an aria-label: an aria-label would hide the face's own
            words, and speech users say what they see (WCAG 2.5.3). The face is a picture of the widget. */}
        <span className="sr-only">{`${w.name}${w.launch ? `, ${IN_THE_APP}` : ", coming soon"}. Show details`}</span>
        <span aria-hidden className="contents">
          <WidgetFace w={w} size={size} />
        </span>
        <span className="wpg-tools t-label" aria-hidden>
          Details
        </span>
      </button>
    </div>
  );
});
