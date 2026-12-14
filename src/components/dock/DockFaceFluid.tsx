"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { DockFace } from "./DockFace";

/**
 * Round 25: the hero's dock as a picture across a full-width desk whose width the
 * server can't know (the /wallpapers header, the bottom of /thanks).
 *
 * DockFace lays the dock out for one desk width (the hero's collapse rules). Measured
 * on the client, the first paint would have no dock, or the wrong one. So the server
 * draws one face per width band, each laid out for its band's narrowest width, and CSS
 * shows the band the viewport is in (globals.css, .dock-band): whole from the first
 * frame. Once hydrated, only the shown band stays mounted (same markup, so nothing
 * moves), and a resize across a band edge swaps it.
 *
 * The bar stretches to the desk (DockFace, full shape), so a desk wider than its band's
 * floor gets the same items with a little more room, never a clipped one.
 */
export const DOCK_BANDS = [0, 640, 768, 1024, 1280, 1440, 1920] as const;
/** The width each band is laid out for: its floor (the phone band: a 360 phone). */
const bandWidth = (i: number) => Math.max(360, DOCK_BANDS[i]);

type Props = Omit<ComponentProps<typeof DockFace>, "width" | "shape">;

export function DockFaceFluid(props: Props) {
  const [band, setBand] = useState<number | null>(null);
  useEffect(() => {
    const qs = DOCK_BANDS.map((b) => window.matchMedia(`(min-width: ${b}px)`));
    const read = () => setBand(qs.reduce((k, q, i) => (q.matches ? i : k), 0));
    read();
    qs.forEach((q) => q.addEventListener("change", read));
    return () => qs.forEach((q) => q.removeEventListener("change", read));
  }, []);
  return (
    <>
      {DOCK_BANDS.map((_, i) =>
        band === null || band === i ? (
          <div key={i} className="dock-band" data-band={i}>
            <DockFace {...props} width={bandWidth(i)} />
          </div>
        ) : null,
      )}
    </>
  );
}
