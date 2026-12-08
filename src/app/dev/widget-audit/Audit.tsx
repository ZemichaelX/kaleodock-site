"use client";

import type { CSSProperties } from "react";
import { CODE_WIDGETS, TILE, type WidgetSize } from "@/components/widgets/frame/WidgetFrame";
import { hasFace } from "@/components/widgets/frame/FrameFace";
import { WidgetFace } from "@/components/sections/widgetsPage/WidgetFace";
import { tintStyle } from "@/components/sections/wall/WallCard";
import { DESK_WALL, wallUrl } from "@/components/sections/widgetsPage/desks";
import { CATALOG_CATEGORIES, CATALOG_LAUNCH, CATALOG_SOON, CATALOG_TOTAL, GROUP_COUNT, WIDGET_CATALOG } from "@/lib/widgetCatalog";

const SIZES: WidgetSize[] = ["S", "M", "L"];
const TONES = ["light", "dark"] as const;

/**
 * The audit sheet. Each widget is a row; each tone a desk (the /widgets desk,
 * data-tone light or dark) holding the widget's S, M and L cards at their true
 * sizes. Every card carries data-audit-tile, data-widget, data-size, data-tone,
 * data-migrated and data-code for the spacing script.
 */
export function Audit({
  cat,
  names,
  migrated,
  tone,
  size,
  index,
  accent,
  accentDark,
}: {
  cat?: string;
  names?: string;
  migrated?: boolean;
  tone?: string;
  size?: string;
  index?: boolean;
  accent?: string;
  accentDark?: string;
}) {
  const cats = cat ? cat.split(",").map((c) => c.trim()) : null;
  const only = names ? new Set(names.split(",").map((n) => n.trim())) : null;
  const list = WIDGET_CATALOG.filter((w) => (!cats || cats.includes(w.category)) && (!only || only.has(w.name)) && (!migrated || hasFace(w.name)));
  if (index) {
    const data = {
      total: CATALOG_TOTAL,
      launch: CATALOG_LAUNCH,
      soon: CATALOG_SOON,
      groups: GROUP_COUNT,
      categories: CATALOG_CATEGORIES,
      code: CODE_WIDGETS,
      widgets: list.map((w) => ({ name: w.name, category: w.category, launch: w.launch, migrated: hasFace(w.name) })),
    };
    return (
      <pre id="audit-index" style={{ padding: 16, fontSize: 12 }}>
        {JSON.stringify(data)}
      </pre>
    );
  }
  const tones = TONES.filter((t) => !tone || t === tone);
  const sizes = SIZES.filter((s) => !size || s === size);
  const hex = (c?: string) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : undefined);
  const vars = hex(accent) ? ({ "--accent": hex(accent) } as CSSProperties) : undefined;
  const darkAccent = hex(accentDark) ? ({ "--accent": hex(accentDark) } as CSSProperties) : undefined;
  return (
    <main className="min-h-screen bg-[#ece8de] p-6 text-[#16181b]" style={vars} data-audit-ready="">
      <h1 className="mb-4 font-display text-[18px] font-medium">
        Widget audit: {list.length} widgets, {list.length * tones.length * sizes.length} cards
      </h1>
      <div className="flex flex-col gap-6">
        {list.map((w) => {
          const wall = DESK_WALL[w.category];
          return (
            <section key={w.name} className="flex flex-col gap-2" data-audit-row={w.name}>
              <h2 className="text-[13px] font-semibold">
                {w.name} <span className="font-normal opacity-70">({w.category}, {w.launch ? "at launch" : "coming soon"}{hasFace(w.name) ? "" : ", not on the frame yet"})</span>
              </h2>
              <div className="flex flex-wrap gap-4">
                {tones.map((t) => (
                  <div
                    key={t}
                    className="wpg-desk"
                    data-tone={t}
                    style={{ marginInline: 0, padding: 24, borderRadius: 24, display: "flex", alignItems: "flex-start", gap: 24, "--wall": `url(${wallUrl(wall.src)})`, ...(t === "dark" ? darkAccent : undefined) } as CSSProperties}
                  >
                    {sizes.map((s) => (
                      <div
                        key={s}
                        className="wpg-card is-static"
                        data-size={s}
                        data-audit-tile=""
                        data-widget={w.name}
                        data-tone={t}
                        data-migrated={hasFace(w.name) ? "" : undefined}
                        data-code={(CODE_WIDGETS as readonly string[]).includes(w.name) ? "" : undefined}
                        style={{ width: TILE[s].w, height: TILE[s].h, flex: "none", ...tintStyle(w) }}
                      >
                        <WidgetFace w={w} size={s} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
