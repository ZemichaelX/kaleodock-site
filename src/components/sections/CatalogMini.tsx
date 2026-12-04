"use client";

/**
 * Previews for the widget catalogue: each widget drawn in its own style, with
 * its own icon, at three sizes. S (1 x 1) shows the one reading, M (2 x 1)
 * adds a line of context, L (2 x 2, "w" in the catalogue) shows the full
 * widget: more days, more rows, a real chart. Clock, date and weather read
 * the same live sources as the rest of the page (the visitor's clock, the
 * New York reading).
 *
 * The previews live in src/components/widgets/mini/: parts (the shared type
 * scale and pieces), kinds (generic readings), live, rich, build and tool,
 * and spec (the table: every catalogue name has exactly one entry).
 */

import type { ReactNode } from "react";
import { T } from "@/components/widgets/ui";
import { MiniBody, MiniIcon, hasMini } from "@/components/widgets/mini/spec";
import { zOf, type MiniSize } from "@/components/widgets/mini/parts";

export { MiniBody, MiniIcon, hasMini };
export type { MiniSize };

/** Outer sizes for a preview card on its own (the contact sheet, a featured slot). */
export const MINI_CARD: Record<"s" | "m" | "l", { w: number; h: number }> = {
  s: { w: 168, h: 148 },
  m: { w: 348, h: 148 },
  l: { w: 348, h: 308 },
};

/**
 * A preview in its own card: the widget frame (radius 16, 12px padding on S,
 * 16px on M and L), the title row with the widget's icon, then the body.
 */
export function MiniCard({ name, z, className = "", extra }: { name: string; z: MiniSize; className?: string; extra?: ReactNode }) {
  const size = zOf(z);
  const box = MINI_CARD[size];
  return (
    <div className={`kwidget wq-card flex flex-col overflow-hidden rounded-[16px] ${size === "s" ? "p-3" : "p-4"} ${className}`} style={{ width: box.w, height: box.h, ["--wq-ink" as string]: "var(--ink)", ["--wq-ink-rgb" as string]: "var(--ink-rgb)" }}>
      <div className="flex min-h-5 items-center gap-2">
        <MiniIcon name={name} className={`h-4 w-4 shrink-0 ${T.ink2}`} />
        <span className={`${T.label} ${T.ink2} whitespace-nowrap font-semibold`}>{name}</span>
        {extra}
      </div>
      <div className={`mt-2 flex min-h-0 min-w-0 flex-1 ${size === "l" ? "items-stretch" : "items-center"}`}>
        <MiniBody name={name} z={size} />
      </div>
    </div>
  );
}
