"use client";

import { memo, useEffect, useMemo } from "react";
import { asStyle, sceneVars } from "@/lib/sceneVars";
import { setScrolled } from "@/lib/scrolled";
import { TopNav } from "@/components/TopNav";
import { rasterizeWallpapers } from "@/lib/wallpaperRaster";
import { DragLayer } from "@/components/playground/Layers";
import { SmoothScroll } from "@/lib/smoothScroll";
import { Hero } from "@/components/hero/Hero";
import { ScenesStatic } from "@/components/sections/ScenePicker";
import { BeforeAfter } from "@/components/sections/BeforeAfter";
import { IslandSection } from "@/components/sections/IslandSection";
import { LiveScope } from "@/components/sections/catalog/LiveScope";
import { ControlCenter } from "@/components/sections/ControlCenter";
import { ShowcaseSection } from "@/components/sections/Showcase";
import { LightSection, SetupSection, StylesSection } from "@/components/sections/MoreSections";
import { FaqSection, PricingSection } from "@/components/sections/Sections";
import { WidgetsSection } from "@/components/sections/WidgetsSection";
import { WallpapersSection } from "@/components/sections/Wallpapers";
import type { Gallery } from "@/lib/wallpaperGallery";
import { DemoVideoContext, TourSection } from "@/components/sections/Tour";
import { SiteFooter } from "@/components/SiteFooter";
import { ArtContext, type ArtName } from "@/components/hero/art";
import type { SceneId } from "@/lib/scenes";
import { SceneProvider, useMedia, useScene } from "@/lib/state";


function Shell({ wallpapers, gallery }: { wallpapers: Partial<Record<SceneId, string>>; gallery: Gallery }) {
  const { scene, ink, style, reduced } = useScene();
  const narrow = useMedia("(max-width: 767px)");

  // Wallpapers that are SVGs get rendered to decoded bitmaps in idle time.
  useEffect(() => rasterizeWallpapers(), []);

  // Sections out of view pause their CSS loops (waveforms, blinking colons,
  // live dots), so off-screen motion costs no style or layer work per frame.
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.toggleAttribute("data-off", !e.isIntersecting);
    });
    document.querySelectorAll("section[id]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    document.documentElement.style.background = scene.page;
    document.documentElement.dataset.scene = scene.id;
  }, [scene]);

  const vars = useMemo(() => asStyle(sceneVars(scene, ink)), [scene, ink]);

  return (
    <div
      className="experience min-h-screen bg-[var(--page)] text-[var(--page-ink)]"
      style={vars}
      data-ink={ink}
      data-page-tone={scene.ink === "dark" ? "light" : "dark"}
      data-style={style}
      data-reduced={reduced ? "" : undefined}
    >
      <div className="page-fade" aria-hidden />
      <p className="sr-only" aria-live="polite">
        {scene.name} scene
      </p>
      <PageSections wallpapers={wallpapers} gallery={gallery} narrow={narrow} reduced={reduced} />
      {/* The dock and its edit tray live in the hero desktop (Hero.tsx), so nothing fixed sits over the page. */}
      <SiteFooter className="site-wrap is-bleed pb-12 pt-10 md:pt-16" />
      <TopNav home />
      <DragLayer />
      <SmoothScroll />
    </div>
  );
}

/**
 * The page's sections, memoised: a Scene switch re-renders only the sections
 * that read the Scene themselves, never all of them from the top. The Scene's
 * colours reach the rest through the root's CSS custom properties.
 */
const PageSections = memo(function PageSections({ wallpapers, gallery, narrow, reduced }: { wallpapers: Partial<Record<SceneId, string>>; gallery: Gallery; narrow: boolean; reduced: boolean }) {
  return (
          <main>
            <Hero onScrolled={setScrolled} />
            {(reduced || narrow) && <ScenesStatic />}
            <LiveScope margin="15%"><IslandSection /></LiveScope>
            <LiveScope margin="15%"><ControlCenter /></LiveScope>
            <LiveScope margin="15%"><ShowcaseSection wallpapers={wallpapers} gallery={gallery} /></LiveScope>
            <LiveScope margin="15%"><BeforeAfter /></LiveScope>
            <LiveScope margin="15%"><TourSection wallpapers={wallpapers} gallery={gallery} /></LiveScope>
            <LiveScope margin="15%"><WidgetsSection /></LiveScope>
            {/* Wallpapers: try one on the hero desktop (gallery read at build time in page.tsx). */}
            <LiveScope margin="15%"><WallpapersSection gallery={gallery} /></LiveScope>
            <LiveScope margin="15%"><StylesSection /></LiveScope>
            <LiveScope margin="15%"><LightSection /></LiveScope>
            <LiveScope margin="15%"><SetupSection /></LiveScope>
            <LiveScope margin="15%"><PricingSection /></LiveScope>
            <LiveScope margin="15%"><FaqSection /></LiveScope>
          </main>
  );
});

const EMPTY_GALLERY: Gallery = {};

export function Experience({
  icons,
  wallpapers,
  art = {},
  demo = null,
  gallery = EMPTY_GALLERY,
}: {
  icons: Record<string, string>;
  wallpapers: Partial<Record<SceneId, string>>;
  art?: Partial<Record<ArtName, string>>;
  demo?: string | null;
  gallery?: Gallery;
}) {
  return (
    <SceneProvider icons={icons} wallpapers={wallpapers}>
      <ArtContext.Provider value={art}>
        <DemoVideoContext.Provider value={demo}>
          <Shell wallpapers={wallpapers} gallery={gallery} />
        </DemoVideoContext.Provider>
      </ArtContext.Provider>
    </SceneProvider>
  );
}
