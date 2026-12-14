import type { CSSProperties } from "react";
import type { CatalogWidget } from "@/lib/widgetCatalog";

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
  return w.tint ? ({ "--accent": w.tint, "--accent-ink": inkOn(w.tint), "--kd-accent-chip": w.tint, "--kd-accent-on": inkOn(w.tint), "--kd-accent-chip-l": w.tint, "--kd-accent-on-l": inkOn(w.tint), "--kd-accent-chip-d": w.tint, "--kd-accent-on-d": inkOn(w.tint) } as CSSProperties) : undefined;
}
