"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { Dock } from "@/components/hero/Dock";
import { Hero, ScenesStatic } from "@/components/hero/Hero";
import { FaqSection, PricingSection, WidgetsSection } from "@/components/sections/Sections";
import type { SceneId } from "@/lib/scenes";
import { SceneProvider, useMedia, useScene } from "@/lib/state";

const INK = {
  dark: { ink: "#1B1F1D", rgb: "27 31 29" },
  light: { ink: "#F6F2EA", rgb: "246 242 234" },
};

function Shell() {
  const { scene, ink, style, mode, reduced } = useScene();
  const [scrolled, setScrolled] = useState(false);
  const onScrolled = useCallback((v: boolean) => setScrolled(v), []);
  const narrow = useMedia("(max-width: 767px)");

  useEffect(() => {
    document.documentElement.style.background = scene.page;
    document.documentElement.dataset.glass = mode;
    document.documentElement.dataset.scene = scene.id;
  }, [scene, mode]);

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
      data-style={style}
      data-reduced={reduced ? "" : undefined}
    >
      <p className="sr-only" aria-live="polite">
        {scene.name} scene
      </p>
      <main>
        <Hero onScrolled={onScrolled} />
        {(reduced || narrow) && <ScenesStatic />}
        <WidgetsSection />
        <PricingSection />
        <FaqSection />
      </main>
      <Dock scrolled={scrolled} />
    </div>
  );
}

export function Experience({ icons, wallpapers }: { icons: Record<string, string>; wallpapers: Partial<Record<SceneId, string>> }) {
  return (
    <SceneProvider icons={icons} wallpapers={wallpapers}>
      <Shell />
    </SceneProvider>
  );
}
