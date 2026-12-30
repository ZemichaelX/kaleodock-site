"use client";

import { memo, useEffect, useState } from "react";
import { asStyle, sceneVars } from "@/lib/sceneVars";
import { toneForInk } from "@/lib/tone";
import { setScrolled } from "@/lib/scrolled";
import { SkipLink } from "@/components/SkipLink";
import { CheckoutNotice } from "@/components/BuyButton";
import { PaymentLink } from "@/components/PaymentLink";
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
import { scrollToSettled } from "@/lib/smoothScroll";
import { SiteFooter } from "@/components/SiteFooter";
import { ClosingBand } from "@/components/ClosingBand";
import { ArtContext, type ArtName } from "@/components/hero/art";
import type { SceneId } from "@/lib/scenes";
import { RealClock, SceneProvider, useMedia, useScene } from "@/lib/state";

// Below the fold: each heavy section is its own chunk, loaded on the first input and
// mounted as it comes near (DeferredSection.tsx). Heights: phones, then md up (round 25:
// measured; Before and after and Try it follow the screen's height, as the sections do).
const BeforeAfter = deferred("compare", () => import("@/components/sections/BeforeAfter").then((m) => m.BeforeAfter), { id: "compare", height: [846, "calc(100svh + 278px)"] });
const TourSection = deferred<{ wallpapers: Partial<Record<SceneId, string>>; gallery: Gallery }>("try", () => import("@/components/sections/Tour").then((m) => m.TourSection), { id: "try", height: [968, "calc(100svh + 378px)"] });
const EverydaySection = deferred("everyday", () => import("@/components/sections/Everyday").then((m) => m.EverydaySection), { id: "everyday", height: [1280, 1315] });
// Round 16: "More than a taskbar." (Figma 478:30104), after Useful every day.
const MoreThanTaskbarSection = deferred("more", () => import("@/components/sections/moreThanTaskbar/MoreThanTaskbar").then((m) => m.MoreThanTaskbarSection), { id: "more", height: [3130, 1234] });
const WidgetsSection = deferred("widgets", () => import("@/components/sections/WidgetsSection").then((m) => m.WidgetsSection), { id: "widgets", height: [1215, 1375] });
const WallpapersSection = deferred("wallpapers", () => import("@/components/sections/Wallpapers").then((m) => m.WallpapersSection), { id: "wallpapers", height: [830, 990] });
const StylesSection = deferred("styles", () => import("@/components/sections/MoreSections").then((m) => m.StylesSection), { id: "styles", height: [780, 730] });
const LightSection = deferred("light", () => import("@/components/sections/MoreSections").then((m) => m.LightSection), { id: "light", height: [800, 795] });
const SetupSection = deferred("setup", () => import("@/components/sections/MoreSections").then((m) => m.SetupSection), { id: "setup", height: [1110, 880] });
const scrollToSection = (el: Element) => scrollToSettled(el);

function Shell({ wallpapers, gallery }: { wallpapers: Partial<Record<SceneId, string>>; gallery: Gallery }) {
  const { scene, style, reduced } = useScene();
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
    // Round 18: sections more than half a screen away drop their glass blur (globals.css,
    // "Round 18: blur only where it shows"); it is back before they can be seen.
    const far = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.target.toggleAttribute("data-far", !e.isIntersecting);
      },
      { rootMargin: "50% 0px 50% 0px" },
    );
    const seen = new WeakSet<Element>();
    const watch = () =>
      document.querySelectorAll("section[id]").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        io.observe(el);
        far.observe(el);
      });
    watch();
    // Sections that load later (DeferredSection.tsx) are watched as they mount.
    const main = document.querySelector("main");
    const mo = new MutationObserver(watch);
    if (main) mo.observe(main, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      far.disconnect();
      mo.disconnect();
    };
  }, []);

  // Hydrated: what the server rendered for its 1440x900 guess has been laid out for
  // this screen (globals.css hides the phone's dock until then, round 11).
  useEffect(() => {
    document.documentElement.setAttribute("data-hydrated", "");
  }, []);

  /*
   * The Scene's tokens on the root: React writes them once, for the first
   * Scene (the server's HTML has them). After that applySceneToRoot (state.tsx,
   * setScene and setStyle) is their only writer, a frame ahead of the React
   * update. Round 14: when React wrote them too, its commit could land before
   * that frame and restyle the whole page inside the commit task (a long task).
   */
  // Round 25 (docs/tone.md): the root declares the page's tone (data-tone, the "page" group);
  // lib/tone.ts changes it with the Scene. Its ink comes from src/app/tone.css.
  const [root] = useState(() => ({
    vars: asStyle(sceneVars(scene)),
    tone: toneForInk(scene.ink),
    page: scene.page,
    id: scene.id,
  }));
  useEffect(() => {
    // First paint (24 Dec): a booted Desktop pick keeps its own page colour (heroBoot.ts).
    if (!(root.id === "desktop" && document.documentElement.hasAttribute("data-boot-pick"))) document.documentElement.style.background = root.page;
    document.documentElement.dataset.scene = root.id;
  }, [root]);

  return (
    <div
      className="experience min-h-screen bg-[var(--page)] text-[var(--page-ink)]"
      style={root.vars}
      data-tone={root.tone}
      data-tone-group="page"
      data-style={style}
      data-reduced={reduced ? "" : undefined}
    >
      {/* KD-012: the menu comes first in the page (it took 72 to 98 Tab presses after the
          footer), after a skip link. It is fixed at z 55, the only thing at that level, so
          moving it in the DOM changes nothing in paint order. */}
      <SkipLink />
      <TopNav home tone={root.tone} />
      <div className="page-fade" aria-hidden />
      <p className="sr-only" aria-live="polite">
        {scene.name} scene
      </p>
      <PageSections wallpapers={wallpapers} gallery={gallery} narrow={narrow} reduced={reduced} />
      {/* The dock and its edit tray live in the hero desktop (Hero.tsx), so nothing fixed sits over the page. */}
      {/* Round 24: "Make Windows yours.", as on every page. */}
      <ClosingBand />
      <SiteFooter />
      <BackToTop tone={root.tone} />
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
          <main id="main" tabIndex={-1}>
            {/* KD-467: the hero's clocks show the visitor's own time (state.tsx, RealClock). */}
            <RealClock>
              <Hero onScrolled={setScrolled} />
            </RealClock>
            {(reduced || narrow) && <ScenesStatic />}
            {/* Round 10: the why (before and after), one desk to try, then the everyday tools. */}
            <LiveScope margin="15%"><BeforeAfter /></LiveScope>
            <LiveScope margin="15%"><TourSection wallpapers={wallpapers} gallery={gallery} /></LiveScope>
            <LiveScope margin="15%"><EverydaySection /></LiveScope>
            <LiveScope margin="15%"><MoreThanTaskbarSection /></LiveScope>
            <LiveScope margin="15%"><WidgetsSection /></LiveScope>
            {/* Wallpapers: try one on the hero desktop (gallery read at build time in page.tsx). */}
            <LiveScope margin="15%"><WallpapersSection /></LiveScope>
            <LiveScope margin="15%"><StylesSection /></LiveScope>
            <LiveScope margin="15%"><LightSection /></LiveScope>
            <LiveScope margin="15%"><SetupSection /></LiveScope>
            <LiveScope margin="15%"><PricingSection /></LiveScope>
            <LiveScope margin="15%"><FaqSection /></LiveScope>
            {/* Round 1S: a Buy that can't open says so where the visitor is, as on every other page. */}
            <CheckoutNotice />
            <PaymentLink />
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
