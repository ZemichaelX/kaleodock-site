"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { Dock } from "@/components/playground/Dock";
import { EditTray } from "@/components/playground/EditTray";
import { DragLayer } from "@/components/playground/Layers";
import { SmoothScroll } from "@/lib/smoothScroll";
import { Hero, ScenesStatic } from "@/components/hero/Hero";
import { BeforeAfter } from "@/components/sections/BeforeAfter";
import { IslandSection } from "@/components/sections/IslandSection";
import { LightSection, SetupSection, StylesSection } from "@/components/sections/MoreSections";
import { FaqSection, PricingSection } from "@/components/sections/Sections";
import { WidgetsSection } from "@/components/sections/WidgetsSection";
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
  const [scrolled, setScrolled] = useState(false);
  const onScrolled = useCallback((v: boolean) => setScrolled(v), []);
  const narrow = useMedia("(max-width: 767px)");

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
        <Hero onScrolled={onScrolled} />
        {(reduced || narrow) && <ScenesStatic />}
        <IslandSection />
        <BeforeAfter />
        <WidgetsSection />
        <StylesSection />
        <LightSection />
        <SetupSection />
        <PricingSection />
        <FaqSection />
      </main>
      <SiteFooter className="border-t border-[var(--page-line)] px-4 pb-28 pt-12 md:px-[max(24px,4vw)] md:pb-32" />
      <Dock scrolled={scrolled} />
      <EditTray />
      <DragLayer />
      <SmoothScroll />
    </div>
  );
}

export function Experience({
  icons,
  wallpapers,
  art = {},
}: {
  icons: Record<string, string>;
  wallpapers: Partial<Record<SceneId, string>>;
  art?: Partial<Record<ArtName, string>>;
}) {
  return (
    <SceneProvider icons={icons} wallpapers={wallpapers}>
      <ArtContext.Provider value={art}>
        <Shell />
      </ArtContext.Provider>
    </SceneProvider>
  );
}
