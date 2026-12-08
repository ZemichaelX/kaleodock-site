"use client";

import type { CSSProperties } from "react";
import { ClockWidget, FocusWidget, WeatherWidget, type TileAttrs } from "@/components/kit/HeroDesk";
import { DESK_WALL, wallUrl } from "@/components/sections/widgetsPage/desks";

const TONES = ["light", "dark"] as const;
/** The Desktop Scene's accent on Light glass and its light accent on Dark (Figma Home 122:38). */
const ACCENT = { light: "#2d62c9", dark: "#9dbdff" } as const;

/**
 * Round 16: the hero's desk cards (src/components/kit/HeroDesk.tsx) on the audit
 * sheet, for the extra "Hero desk" pass of scripts/widget-spacing.mjs. Each tone is
 * a desk with the three 1440 cards (Clock M, Weather S, Focus timer S) and the phone
 * card (Clock S), each tagged like a catalogue card (data-audit-tile, data-widget,
 * data-size, data-tone, data-migrated). The tone is set the way the hero sets it:
 * data-leg-ink on the card (dark ink on Light, light ink on Dark), inside an
 * .experience in the Clear style.
 */
export function HeroAudit({ tone }: { tone?: string }) {
  const tones = TONES.filter((t) => !tone || t === tone);
  const wall = DESK_WALL.Time;
  const tile = (name: string, size: "S" | "M", t: (typeof TONES)[number]): TileAttrs => ({
    "data-audit-tile": "",
    "data-widget": name,
    "data-size": size,
    "data-tone": t,
    "data-migrated": "",
    "data-leg-ink": t === "light" ? "dark" : "light",
  });
  return (
    <main className="min-h-screen bg-[#ece8de] p-6 text-[#16181b]" data-audit-ready="">
      <h1 className="mb-4 font-display text-[18px] font-medium">Hero desk cards: 4 cards, {4 * tones.length} variants</h1>
      <div className="experience flex flex-wrap gap-4" data-style="clear" data-ink="dark" style={{ "--ink": "#16181b", "--ink-rgb": "22 24 27" } as CSSProperties}>
        {tones.map((t) => (
          <div
            key={t}
            className="wpg-desk"
            data-tone={t}
            style={{ marginInline: 0, padding: 24, borderRadius: 24, display: "flex", alignItems: "flex-start", gap: 24, "--wall": `url(${wallUrl(wall.src)})`, "--accent": ACCENT[t] } as CSSProperties}
          >
            <ClockWidget size="M" tile={tile("Hero Clock", "M", t)} />
            <WeatherWidget tile={tile("Hero Weather", "S", t)} />
            <FocusWidget tile={tile("Hero Focus timer", "S", t)} />
            <ClockWidget size="S" tile={tile("Hero Clock (phone)", "S", t)} />
          </div>
        ))}
      </div>
    </main>
  );
}
