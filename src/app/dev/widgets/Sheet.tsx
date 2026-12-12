"use client";

import { useEffect, useMemo, type CSSProperties } from "react";
import { Widget, WIDGET_WIDTH } from "@/components/hero/widgets";
import { WidgetFace } from "@/components/sections/widgetsPage/WidgetFace";
import { SIZE_PX, WIDGET_NAMES, WIDGET_ORDER, WidgetCard, type WSize } from "@/components/widgets/Widgets";
import { SCENE_BY_ID, wallpaperCss, type SceneId } from "@/lib/scenes";
import { SceneProvider, useScene } from "@/lib/state";
import { CATALOG_CATEGORIES, WIDGET_CATALOG, type CatalogSize } from "@/lib/widgetCatalog";

const INK = {
  dark: { ink: "#1B1F1D", rgb: "27 31 29" },
  light: { ink: "#F6F2EA", rgb: "246 242 234" },
};

/** Catalogue tile sizes: 155px columns and 148px rows are the tightest desktop case (1920 wide); phones use 174 and 136. */
const GAP = 12;
const tiles = (col: number, row: number): Record<CatalogSize, { w: number; h: number }> => ({
  S: { w: col, h: row },
  M: { w: col * 2 + GAP, h: row },
  L: { w: col * 2 + GAP, h: row * 2 + GAP },
});

function Inner({ sceneId, part, cat, phone, unit }: { sceneId: SceneId; part: string; cat?: string; phone?: boolean; unit?: number }) {
  // `unit` draws square cells of that size: 128 is the home wall on phones, the tightest real case.
  const ROW = unit ?? (phone ? 136 : 148);
  const TILE = tiles(unit ?? (phone ? 174 : 155), ROW);
  const { scene, setScene, ink, style, reduced } = useScene();
  useEffect(() => setScene(sceneId, { fromUser: false }), [sceneId, setScene]);
  const vars = useMemo(() => {
    const i = INK[ink];
    const pageInk = INK[scene.ink];
    return {
      "--accent": scene.accent,
      "--accent-ink": scene.accentInk,
      "--kd-accent-chip": scene.accentChip,
      "--kd-accent-on": scene.accentInk,
      "--kd-accent-chip-l": scene.chipLight,
      "--kd-accent-on-l": scene.onChip,
      "--kd-accent-chip-d": scene.accentChip,
      "--kd-accent-on-d": scene.accentInk,
      "--ink": i.ink,
      "--ink-rgb": i.rgb,
      "--light-angle": scene.lightAngle,
      "--lx": scene.light[0],
      "--ly": scene.light[1],
      "--hlx": `${Math.round(50 - scene.light[0] * 50)}%`,
      "--hly": `${Math.round(50 - scene.light[1] * 50)}%`,
      "--page": scene.page,
      "--page-ink": scene.pageInk,
      "--page-ink-rgb": pageInk.rgb,
    } as CSSProperties;
  }, [scene, ink]);
  const label = "font-display text-[18px] font-medium";
  return (
    <div
      className="experience min-h-screen bg-[var(--page)] p-6 text-[var(--page-ink)]"
      style={vars}
      data-tone={scene.ink === "dark" ? "light" : "dark"}
      data-style={style}
      data-reduced={reduced ? "" : undefined}
      data-sheet-ready={scene.id === sceneId ? "" : undefined}
    >
      {part === "six" && (
        <div className="flex flex-col gap-6 rounded-[16px] p-6" style={{ background: wallpaperCss(scene) }}>
          {WIDGET_ORDER.map((id) => (
            <div key={id} className="flex flex-col gap-2" data-shot={id}>
              <span className={`${label} w-fit rounded-[8px] bg-[var(--page)] px-2`}>{WIDGET_NAMES[id]}</span>
              <div className="flex items-start gap-6">
                {(["S", "M", "L"] as WSize[]).map((sz) => (
                  <div key={sz} style={{ width: SIZE_PX[sz].w, height: SIZE_PX[sz].h }} data-shot={`${id}-${sz}`}>
                    <WidgetCard id={id} size={sz} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {part === "dock" && (
        <div className="flex flex-wrap items-center gap-3 rounded-[16px] p-10" style={{ background: wallpaperCss(scene) }}>
          <div className="kwidget flex items-center gap-2 rounded-[20px] p-2" data-shot="dock">
            {WIDGET_ORDER.map((id) => (
              <div key={id} className="kwidget rounded-[12px]" style={{ width: WIDGET_WIDTH[id], height: 44 }}>
                <Widget id={id} scene={scene.id} />
              </div>
            ))}
          </div>
        </div>
      )}
      {part === "minis" && (
        <>
          <div data-catalog className="flex flex-col gap-4" style={{ "--cat-row": `${ROW}px` } as CSSProperties}>
            {WIDGET_CATALOG.filter((w) => !cat || w.category === cat).map((w) => (
              <div key={w.name} className="flex items-start gap-3" data-shot={w.name}>
                {(["S", "M", "L"] as CatalogSize[]).map((size) => (
                  <div key={size} style={{ width: TILE[size].w, height: TILE[size].h }}>
                    <WidgetFace w={w} size={size} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
      {part === "cats" && (
        <ul className="flex flex-col gap-1">
          {CATALOG_CATEGORIES.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Sheet({ sceneId, part, cat, phone, unit }: { sceneId: string; part: string; cat?: string; phone?: boolean; unit?: number }) {
  const id = (sceneId in SCENE_BY_ID ? sceneId : "focus") as SceneId;
  return (
    <SceneProvider icons={{}} wallpapers={{}}>
      <Inner sceneId={id} part={part} cat={cat} phone={phone} unit={unit} />
    </SceneProvider>
  );
}
