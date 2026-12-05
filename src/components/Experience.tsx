"use client";

import { memo, Suspense, useEffect, useMemo } from "react";
import { asStyle, sceneVars } from "@/lib/sceneVars";
import { setScrolled } from "@/lib/scrolled";
import { TopNav } from "@/components/TopNav";
import { rasterizeWallpapers } from "@/lib/wallpaperRaster";
import { DragLayer } from "@/components/playground/Layers";
import { SmoothScroll } from "@/lib/smoothScroll";
import { Hero } from "@/components/hero/Hero";
import { ScenesStatic } from "@/components/sections/ScenePicker";
import { LiveScope } from "@/components/sections/catalog/LiveScope";
import { BackToTop } from "@/components/BackToTop";
import { FaqSection, PricingSection } from "@/components/sections/Sections";
import type { Gallery } from "@/lib/wallpaperGallery";
import { DemoVideoContext } from "@/components/sections/DemoVideo";
import { deferred, useDeferredSections } from "@/components/DeferredSection";
import { scrollToEl } from "@/lib/smoothScroll";
import { SiteFooter } from "@/components/SiteFooter";
import { ArtContext, type ArtName } from "@/components/hero/art";
import type { SceneId } from "@/lib/scenes";
import { SceneProvider, useMedia, useScene } from "@/lib/state";

// Below the fold: each heavy section is its own chunk, loaded on the first input and
// mounted as it comes near (DeferredSection.tsx). Heights: phones, then md up.
const BeforeAfter = deferred("compare", () => import("@/components/sections/BeforeAfter").then((m) => m.BeforeAfter), { id: "compare", height: [600, 1050] });
const TourSection = deferred<{ wallpapers: Partial<Record<SceneId, string>>; gallery: Gallery }>("try", () => import("@/components/sections/Tour").then((m) => m.TourSection), { id: "try", height: [850, 1150] });
const EverydaySection = deferred("everyday", () => import("@/components/sections/Everyday").then((m) => m.EverydaySection), { id: "everyday", height: [1660, 1050] });
const WidgetsSection = deferred("widgets", () => import("@/components/sections/WidgetsSection").then((m) => m.WidgetsSection), { id: "widgets", height: [1440, 1485] });
const WallpapersSection = deferred("wallpapers", () => import("@/components/sections/Wallpapers").then((m) => m.WallpapersSection), { id: "wallpapers", height: [550, 550] });
const StylesSection = deferred("styles", () => import("@/components/sections/MoreSections").then((m) => m.StylesSection), { id: "styles", height: [1530, 612] });
const LightSection = deferred("light", () => import("@/components/sections/MoreSections").then((m) => m.LightSection), { id: "light", height: [1310, 657] });
const SetupSection = deferred("setup", () => import("@/components/sections/MoreSections").then((m) => m.SetupSection), { id: "setup", height: [1085, 637] });
const scrollToSection = (el: Element) => scrollToEl(el);

function Shell({ wallpapers, gallery }: { wallpapers: Partial<Record<SceneId, string>>; gallery: Gallery }) {
  const { scene, ink, style, reduced } = useScene();
  const narrow = useMedia("(max-width: 767px)");
  useDeferredSections(scrollToSection);

  // Wallpapers that are SVGs get rendered to decoded bitmaps in idle time.
  useEffect(() => rasterizeWallpapers(), []);

  // Sections out of view pause their CSS loops (waveforms, blinking colons,
  // live dots), so off-screen motion costs no style or layer work per frame.
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.toggleAttribute("data-off", !e.isIntersecting);
    });
    const seen = new WeakSet<Element>();
    const watch = () =>
      document.querySelectorAll("section[id]").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        io.observe(el);
      });
    watch();
    // Sections that load later (DeferredSection.tsx) are watched as they mount.
    const main = document.querySelector("main");
    const mo = new MutationObserver(watch);
    if (main) mo.observe(main, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  // Hydrated: what the server rendered for its 1440x900 guess has been laid out for
  // this screen (globals.css hides the phone's dock until then, round 11).
  useEffect(() => {
    document.documentElement.setAttribute("data-hydrated", "");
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
      {/* Suspense boundaries (here and in Hero.tsx) let hydration commit each part in its own task, not the whole page in one (round 11). */}
      <Suspense>
        <SiteFooter className="site-wrap is-bleed pb-12 pt-10 md:pt-16" />
      </Suspense>
      <Suspense>
        <TopNav home />
      </Suspense>
      <BackToTop />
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
            {(reduced || narrow) && (
              <Suspense>
                <ScenesStatic />
              </Suspense>
            )}
            {/* Round 10: the why (before and after), one desk to try, then the everyday tools. */}
            <LiveScope margin="15%"><BeforeAfter /></LiveScope>
            <LiveScope margin="15%"><TourSection wallpapers={wallpapers} gallery={gallery} /></LiveScope>
            <LiveScope margin="15%"><EverydaySection /></LiveScope>
            <LiveScope margin="15%"><WidgetsSection /></LiveScope>
            {/* Wallpapers: try one on the hero desktop (gallery read at build time in page.tsx). */}
            <LiveScope margin="15%"><WallpapersSection /></LiveScope>
            <LiveScope margin="15%"><StylesSection /></LiveScope>
            <LiveScope margin="15%"><LightSection /></LiveScope>
            <LiveScope margin="15%"><SetupSection /></LiveScope>
            <LiveScope margin="15%"><Suspense><PricingSection /></Suspense></LiveScope>
            <LiveScope margin="15%"><Suspense><FaqSection /></Suspense></LiveScope>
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
