"use client";

import { Dismiss20Regular, Mail16Regular, Navigation20Regular } from "@fluentui/react-icons";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { BuyButton } from "@/components/BuyButton";
import { RefundNote } from "@/components/RefundNote";
import { PriceChip } from "@/components/PriceChip";
import { LaunchButton } from "@/components/LaunchSignup";
import { useLaunched } from "@/lib/useLaunched";
import { FanLockup } from "@/components/brand/Fan";
import { useScrolled } from "@/lib/scrolled";
import { useMedia, useSceneOptional } from "@/lib/state";
import { asStyle, inkTokens } from "@/lib/sceneVars";
import { deskInkStore, navLegStore } from "@/lib/heroLegibility";

/**
 * The site's own navigation, in a glass bar across the top, so nobody mistakes
 * these links for something that lives in their taskbar. The dock keeps only
 * its own Edit button.
 *
 * On the home page the hero's Island sits clearly below this bar, on phones too
 * (round 14, Figma 121:73: the bar is there from the first frame).
 */
export function TopNav({ home = false }: { home?: boolean }) {
  const scrolled = useScrolled();
  const narrow = useMedia("(max-width: 767px)", false);
  const sc = useSceneOptional();
  // Pages without a Scene (legal pages) are light with dark ink.
  // Round 15: over a page header with its own tone (the Widgets and Wallpapers
  // headers, data-nav-tone), the nav takes that tone's ink, so the clear glass reads.
  const band = useNavTone();
  // Round 18c (owner): on home the hero (the desktop, then the framed card shrinking with the
  // wallpaper's glow in the gutters around it) stays under the nav for its whole exit. While it
  // does, the nav keeps the hero's ink and glass, read from the wallpaper; "over the page" starts
  // only once something else is under it (a toned section, or the page itself).
  const overHero = home && band === "hero";
  const under = band === "hero" ? null : band;
  // Over the page (past the hero, or any page but home), the nav reads in the page's own ink.
  const overPage = !home || (scrolled && !overHero);
  const pageInk = sc?.scene ? (lum(sc.scene.pageInk) > 0.5 ? "light" : "dark") : "dark";
  // Round 15 (hero legibility, Figma 454:25591): over the hero, the ink comes from
  // the wallpaper behind the nav's own box (heroLegibility.ts), not from the Scene.
  const heroLeg = useSyncExternalStore(navLegStore.subscribe, navLegStore.get, navLegStore.server);
  // Round 18: until that reading is in, the desktop's own ink for the wallpaper on screen (the
  // night pair's on a dark system), not the Scene's.
  const deskInk = useSyncExternalStore(deskInkStore.subscribe, deskInkStore.get, deskInkStore.server);
  const ink = sc?.style === "solid" ? "light" : under ? (under === "dark" ? "light" : "dark") : overPage ? pageInk : (heroLeg?.ink ?? deskInk ?? sc?.ink ?? "dark");
  // The first-paint ink (heroBoot.ts, html[data-boot-nav]) goes once this render's own is right:
  // off the hero, over the page, or once the desktop's ink is known.
  const ownInk = !home || overPage || !!under || sc?.style === "solid" || heroLeg != null || deskInk !== undefined;
  useLayoutEffect(() => {
    if (ownInk) delete document.documentElement.dataset.bootNav;
  }, [ownInk]);
  // Round 18c (owner: 4.5:1 at every scroll position): at rest at the top the nav is clear glass
  // with the ink measured for its patch of wallpaper. Once the home page moves, everything
  // passes behind it (the card and its glowing gutter, the Scene tiles, a section's edge), so it
  // takes the design's protection for a patch that is part light, part dark: the mixed fill
  // (Light 62%, Dark 55% over the glass; globals.css, "Round 15: hero legibility").
  const navMixed = sc?.style !== "solid" && ((home && scrolled) || (!overPage && !under && !!heroLeg?.mixed));
  // Pages without a Scene (legal pages, docs) read the system setting themselves.
  const systemReduced = useReducedMotion();
  const reduced = (sc?.reduced ?? false) || !!systemReduced;
  const [open, setOpen] = useState(false);
  const LAUNCHED = useLaunched();
  const path = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const hidden = false;
  void narrow;
  const at = (hash: string) => (home ? hash : `/${hash}`);
  const links = [
    { label: "Scenes", href: at("#scenes") },
    { label: "Widgets", href: "/widgets" },
    { label: "Wallpapers", href: "/wallpapers" },
    { label: "Pricing", href: at("#pricing") },
    { label: "FAQ", href: at("#faq") },
    // Round 25 (Figma 662:56703 to 662:56807): Docs after FAQ, before and after launch.
    { label: "Docs", href: "/docs" },
  ];
  // Round 25 (Figma "Site menu - phone" 662:56684): the phone menu's smaller links, under a line.
  const more = [
    { label: "Changelog", href: "/changelog" },
    { label: "Roadmap", href: "/roadmap" },
  ];
  // Docs stays marked on every guide.
  const current = (href: string) => href === path || (href === "/docs" && path.startsWith("/docs/"));
  // Round 25 (owner): the active link. Other pages: the page's own link (aria-current="page").
  // Home: scroll-spy marks Scenes, Pricing or FAQ while that section is under the middle of
  // the screen (aria-current="location"); nothing in the hero or between them.
  const spy = useSectionSpy(home);
  const activeHref = home ? (spy ? at(spy) : null) : (links.find((l) => current(l.href))?.href ?? null);
  const ariaCurrent = (href: string) => (home ? (href === activeHref ? "location" : undefined) : current(href) ? "page" : undefined);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <motion.header
      data-capture-hide
      ref={box}
      className="topnav-wrap pointer-events-none fixed inset-x-0 top-0 z-[55] pt-4"
      initial={false}
      animate={hidden ? { y: -84, opacity: 0 } : { y: 0, opacity: 1 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 36 }}
      inert={hidden || undefined}
    >
      {/* Round 25: with Docs the six links need 1024 px; below that they fold into the menu, as
          on phones. From 1024 to 1279 the launched nav drops its refund note so the button fits. */}
      <nav aria-label="Site" style={asStyle(inkTokens(ink))} data-leg-ink={ink} data-leg-mix={navMixed ? "" : undefined} data-launched={LAUNCHED && path !== "/thanks" ? "" : undefined} className={`topnav pointer-events-auto mx-auto flex h-[52px] items-center gap-1 rounded-[18px] pl-1 pr-1.5 md:h-[60px] lg:grid lg:grid-cols-[1fr_auto_1fr] md:rounded-[20px] md:pl-3 md:pr-2 ${scrolled || !home ? "is-over-page" : ""}`}>
        <Link href={home ? "#top" : "/"} aria-label="Kaleo Dock home" className="flex h-10 items-center justify-self-start rounded-[12px] px-1.5 hover:bg-[var(--chip)]">
          <FanLockup fontSize={18} markSize={24} gap={8} plain tone={ink === "dark" ? "light" : "dark"} intro />
        </Link>
        <NavLinks links={links} active={activeHref} ariaCurrent={ariaCurrent} reduced={reduced} />
        {path === "/thanks" ? (
          // Round 24 (Figma 641:46781): just bought, so no button here; the page has the download.
          <span className="ml-auto justify-self-end lg:ml-0" />
        ) : LAUNCHED ? (
        // Round 24 (Figma 283:46999, 283:47165): the Refund note (S) beside Get the app; the
        // price chip from md up (phones keep the button short).
        <span className="ml-auto flex shrink-0 items-center gap-3 justify-self-end lg:ml-0">
          <RefundNote size="S" className="nav-refund max-[359px]:hidden lg:max-xl:hidden" />
          <BuyButton
            theme={ink === "dark" ? "light" : "dark"}
            className="btn-primary t-button inline-flex h-10 shrink-0 items-center gap-2 rounded-[12px] px-3 md:h-11 md:pl-3.5 md:pr-1.5"
          >
            Get the app
            {/* As in the hero card: the chip deepens the accent under light text and lifts it under dark text, so the small price holds AA. */}
            <PriceChip className={`[&>span:first-child]:opacity-100 max-md:hidden ${ink === "dark" ? "bg-[rgb(0_0_0/0.22)]" : "bg-[rgb(255_253_248/0.3)]"}`} />
          </BuyButton>
        </span>
        ) : (
          <LaunchButton
            icon={<span className="max-md:hidden" aria-hidden><Mail16Regular className="block" /></span>}
            className="btn-primary t-button ml-auto inline-flex h-10 shrink-0 items-center gap-2 justify-self-end rounded-[12px] px-2.5 max-md:text-[14px] max-[359px]:hidden lg:ml-0 md:h-11 md:rounded-[11px] md:px-3.5"
          />
        )}
        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? "Close the menu" : "Open the menu"}
          onClick={() => setOpen((o) => !o)}
          className="topnav-menu ml-1 grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--ink)] lg:hidden"
        >
          {open ? <Dismiss20Regular /> : <Navigation20Regular />}
        </button>
        {/* Round 18b: the parser's end of the nav. Until it is parsed the nav's contents stay
            hidden (globals.css), so a frame painted mid-parse never shows half a logo. */}
        <span className="nav-end" hidden />
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div
            className="menu-sheet pointer-events-auto mx-auto mt-2 max-w-[calc(var(--site-max)+24px)] rounded-[22px] px-2 py-2.5 lg:hidden"
            initial={{ opacity: 0, y: reduced ? 0 : -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -6 }}
            transition={{ duration: reduced ? 0 : 0.16 }}
          >
            {links.map((l) => (
              <Link key={l.label} href={l.href} scroll={!l.href.includes("#")} aria-current={ariaCurrent(l.href)} onClick={() => setOpen(false)} className="menu-link block rounded-[12px] p-3 text-[var(--menu-ink)] hover:bg-[var(--menu-chip)]">
                {l.label}
              </Link>
            ))}
            {!LAUNCHED && (
              <LaunchButton onClick={() => setOpen(false)} className="menu-link block w-full rounded-[12px] p-3 text-left text-[var(--menu-ink)] hover:bg-[var(--menu-chip)]" />
            )}
            <div className="menu-more flex gap-1 pt-1">
              {more.map((l) => (
                <Link key={l.label} href={l.href} aria-current={current(l.href) ? "page" : undefined} onClick={() => setOpen(false)} className="t-nav rounded-[12px] px-3 py-2.5 text-[var(--menu-ink-2)] hover:bg-[var(--menu-chip)]">
                  {l.label}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

/**
 * The tone of what is under the nav: a page header with its own tone
 * (data-nav-tone, the Widgets and Wallpapers headers) or one of the home page's
 * dark and light sections (.sec-dark, .sec-light); "hero" over the home page's hero
 * (round 18c: its whole exit, card and gutter); null over anything else. An observer on a thin band at the nav's middle line across the screen (where the nav is), a watch on
 * the attribute (the Wallpapers header changes it with the wallpaper), and a watch
 * on main's direct children so sections that mount later are seen. No layout reads.
 */
/**
 * Round 25 (owner): the nav's links with the active one marked by a soft pill behind it, the
 * nav pills' radius and height. One pill slides between links (transform and width, 200 ms)
 * and fades in or out where it stands; no motion under reduced motion. The links' offsets are
 * read in a ResizeObserver callback (after layout, only when the row resizes), never while
 * scrolling, so marking a link costs no layout.
 */
function NavLinks({
  links,
  active,
  ariaCurrent,
  reduced,
}: {
  links: { label: string; href: string }[];
  active: string | null;
  ariaCurrent: (href: string) => "page" | "location" | undefined;
  reduced: boolean;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [boxes, setBoxes] = useState<Record<string, { x: number; w: number }>>({});
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const next: Record<string, { x: number; w: number }> = {};
      for (const a of el.querySelectorAll<HTMLElement>("a[data-href]")) next[a.dataset.href!] = { x: a.offsetLeft, w: a.offsetWidth };
      setBoxes(next);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Where the pill stands: the active link's box, or the last one while it fades out.
  const [last, setLast] = useState<string | null>(active);
  if (active && active !== last) setLast(active);
  const at = boxes[active ?? last ?? ""];
  // Slide only from one link to another; appearing or leaving is a fade where it stands.
  const [prevActive, setPrevActive] = useState(active);
  const slide = !!active && !!prevActive && active !== prevActive;
  if (active !== prevActive) setPrevActive(active);
  return (
    <div ref={row} className="nav-links relative hidden items-center gap-2 lg:flex">
      <span
        className="nav-pill pointer-events-none absolute left-0 top-0 h-10 rounded-[12px]"
        data-on={active && at ? "" : undefined}
        data-slide={slide && !reduced ? "" : undefined}
        style={at ? { width: at.w, transform: `translateX(${at.x}px)` } : { width: 0 }}
        aria-hidden
      />
      {links.map((l) => (
        <Link key={l.label} href={l.href} scroll={!l.href.includes("#")} data-href={l.href} aria-current={ariaCurrent(l.href)} className="t-nav relative inline-flex h-10 items-center whitespace-nowrap rounded-[12px] px-3 text-[var(--ink)] hover:bg-[var(--chip)]">
          {l.label}
        </Link>
      ))}
    </div>
  );
}

/**
 * Home's scroll-spy: which of Scenes, Pricing and FAQ is under the screen's middle, or null.
 * IntersectionObserver only (a band from 45% to 50% of the viewport's height), so it reads no
 * layout while scrolling. The sections mount as they come near, so a MutationObserver picks
 * them up when they appear and stops once all three are watched.
 */
const SPY = ["#scenes", "#pricing", "#faq"] as const;
function useSectionSpy(on: boolean): (typeof SPY)[number] | null {
  const [hit, setHit] = useState<(typeof SPY)[number] | null>(null);
  useEffect(() => {
    if (!on) return;
    const inBand = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = `#${(e.target as HTMLElement).id}`;
          if (e.isIntersecting) inBand.add(id);
          else inBand.delete(id);
        }
        setHit(SPY.find((s) => inBand.has(s)) ?? null);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    const watched = new Set<Element>();
    const attach = () => {
      for (const s of SPY) {
        const el = document.querySelector(s);
        if (el && !watched.has(el)) {
          watched.add(el);
          io.observe(el);
        }
      }
      return watched.size === SPY.length;
    };
    let mo: MutationObserver | null = null;
    if (!attach()) {
      mo = new MutationObserver(() => {
        if (attach()) mo?.disconnect();
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }
    return () => {
      io.disconnect();
      mo?.disconnect();
    };
  }, [on]);
  return on ? hit : null;
}

const TONED = "[data-nav-tone], .sec-dark, .sec-light, section#top";
type BandTone = "dark" | "light" | "hero" | null;
function toneOf(el: HTMLElement): BandTone {
  // Round 18c: the home page's hero (its wallpaper decides the ink, TopNav reads it).
  if (el.id === "top" && el.tagName === "SECTION") return "hero";
  const t = el.dataset.navTone;
  if (t === "dark" || t === "light") return t;
  return el.classList.contains("sec-dark") ? "dark" : el.classList.contains("sec-light") ? "light" : null;
}
function useNavTone(): BandTone {
  const [tone, setTone] = useState<BandTone>(null);
  const path = usePathname();
  useEffect(() => {
    const inBand = new Map<HTMLElement, number>();
    const read = () => {
      // The one whose top is lowest is the innermost or the one scrolling in.
      let best: HTMLElement | null = null;
      let top = -Infinity;
      for (const [el, t] of inBand) if (t > top) [best, top] = [el, t];
      setTone(best ? toneOf(best) : null);
    };
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (e.isIntersecting) inBand.set(e.target as HTMLElement, e.boundingClientRect.top);
          else inBand.delete(e.target as HTMLElement);
        }
        read();
      },
      // A thin band at the height of the nav's middle line.
      { rootMargin: "-5% 0px -94% 0px" },
    );
    const attrs = new MutationObserver(read);
    const seen = new Set<Element>();
    const scan = () => {
      for (const el of document.querySelectorAll<HTMLElement>(TONED)) {
        if (seen.has(el)) continue;
        seen.add(el);
        io.observe(el);
        if (el.hasAttribute("data-nav-tone")) attrs.observe(el, { attributes: true, attributeFilter: ["data-nav-tone"] });
      }
    };
    const main = document.querySelector("main");
    const kids = new MutationObserver(scan);
    if (main) {
      kids.observe(main, { childList: true });
      for (const c of main.children) kids.observe(c, { childList: true });
    }
    const id = requestAnimationFrame(() => {
      scan();
      read();
    });
    return () => {
      cancelAnimationFrame(id);
      io.disconnect();
      attrs.disconnect();
      kids.disconnect();
    };
  }, [path]);
  return tone;
}

/** Relative brightness of a #rrggbb colour, 0 to 1. */
function lum(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
}
