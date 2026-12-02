"use client";

import { useEffect, useMemo, useSyncExternalStore, type CSSProperties } from "react";
import { rasterizeWallpapers } from "@/lib/wallpaperRaster";
import { Dock } from "@/components/playground/Dock";
import { EditTray } from "@/components/playground/EditTray";
import { DragLayer } from "@/components/playground/Layers";
import { SmoothScroll } from "@/lib/smoothScroll";
import { Hero } from "@/components/hero/Hero";
import { ScenesStatic } from "@/components/sections/ScenePicker";
import { BeforeAfter } from "@/components/sections/BeforeAfter";
import { IslandSection } from "@/components/sections/IslandSection";
import { LightSection, SetupSection, StylesSection } from "@/components/sections/MoreSections";
import { FaqSection, PricingSection } from "@/components/sections/Sections";
import { WidgetsSection } from "@/components/sections/WidgetsSection";
import { DemoVideoContext, TourSection } from "@/components/sections/Tour";
import { SiteFooter } from "@/components/SiteFooter";
import { ArtContext, type ArtName } from "@/components/hero/art";
import type { SceneId } from "@/lib/scenes";
import { SceneProvider, useMedia, useScene } from "@/lib/state";

const INK = {
  dark: { ink: "#1B1F1D", rgb: "27 31 29" },
  light: { ink: "#F6F2EA", rgb: "246 242 234" },
};

function Shell() {
  const { scene, ink, style, reduced } = useScene();
  const narrow = useMedia("(max-width: 767px)");

  // Wallpapers that are SVGs get rendered to decoded bitmaps in idle time.
  useEffect(() => rasterizeWallpapers(), []);

  useEffect(() => {
    document.documentElement.style.background = scene.page;
    document.documentElement.dataset.scene = scene.id;
  }, [scene]);

  const vars = useMemo(() => {
    const i = INK[ink];
    const pageInk = INK[scene.ink];
    return {
      "--accent": scene.accent,
      "--accent-ink": scene.accentInk,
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

  return (
    <div
      className="experience min-h-screen bg-[var(--page)] text-[var(--page-ink)]"
      style={vars}
      data-ink={ink}
      data-page-tone={scene.ink === "dark" ? "light" : "dark"}
      data-style={style}
      data-reduced={reduced ? "" : undefined}
    >
      <p className="sr-only" aria-live="polite">
        {scene.name} scene
      </p>
      <main>
        <Hero onScrolled={setScrolled} />
        {(reduced || narrow) && <ScenesStatic />}
        <IslandSection />
        <BeforeAfter />
        <TourSection />
        <WidgetsSection />
        <StylesSection />
        <LightSection />
        <SetupSection />
        <PricingSection />
        <FaqSection />
      </main>
      <SiteFooter className="site-footer-clear px-3 pt-10 md:px-[max(24px,4vw)] md:pt-16" />
      <ScrolledDock />
      <EditTray />
      <DragLayer />
      <SmoothScroll />
    </div>
  );
}

/*
 * Whether the page has scrolled past the top. Only the dock cares, so it lives
 * in a small store the dock subscribes to: flipping it at the start of a
 * scroll re-renders the dock, not the whole page.
 */
let scrolledNow = false;
const scrolledListeners = new Set<() => void>();
function setScrolled(v: boolean) {
  if (v === scrolledNow) return;
  scrolledNow = v;
  scrolledListeners.forEach((fn) => fn());
}
function ScrolledDock() {
  const scrolled = useSyncExternalStore(
    (cb) => {
      scrolledListeners.add(cb);
      return () => scrolledListeners.delete(cb);
    },
    () => scrolledNow,
    () => false,
  );
  return <Dock scrolled={scrolled} />;
}

export function Experience({
  icons,
  wallpapers,
  art = {},
  demo = null,
}: {
  icons: Record<string, string>;
  wallpapers: Partial<Record<SceneId, string>>;
  art?: Partial<Record<ArtName, string>>;
  demo?: string | null;
}) {
  return (
    <SceneProvider icons={icons} wallpapers={wallpapers}>
      <ArtContext.Provider value={art}>
        <DemoVideoContext.Provider value={demo}>
          <Shell />
        </DemoVideoContext.Provider>
      </ArtContext.Provider>
    </SceneProvider>
  );
}
