"use client";

import { KitClose20 } from "@/components/icons/kitset/KitClose20";
import { KitMenu20 } from "@/components/icons/kitset/KitMenu20";
import { KitMail16 } from "@/components/icons/kitset/KitMail16";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BuyButton } from "@/components/BuyButton";
import { RefundNote } from "@/components/RefundNote";
import { NavTrialActions } from "@/components/TrialActions";
import { usePrice } from "@/components/PriceProvider";
import { LaunchButton } from "@/components/LaunchSignup";
import { useLaunched } from "@/lib/useLaunched";
import { FanLockup } from "@/components/brand/Fan";
import { useScrolled } from "@/lib/scrolled";
import { useSceneOptional } from "@/lib/state";
import { adoptTones, toneOf, type Tone } from "@/lib/tone";
import { watchNavBands } from "@/lib/navBand";

/**
 * The site's own navigation, in a glass bar across the top, so nobody mistakes
 * these links for something that lives in their taskbar. The dock keeps only
 * its own Edit button.
 *
 * On the home page the hero's Island sits clearly below this bar, on phones too
 * (round 14, Figma 121:73: the bar is there from the first frame).
 */
export function TopNav({ home = false, tone = "light" }: { home?: boolean; /** The nav's tone in the server HTML: its page's (on home, the Desktop's wallpaper behind it). */ tone?: Tone }) {
  const scrolled = useScrolled();
  const sc = useSceneOptional();
  /*
   * Round 25 (owner): text tone, done once (docs/tone.md). The nav is a floating surface: it
   * never relies on what is under it. It declares its tone (data-tone, in the server HTML;
   * the boot script sets a visitor's own before the first paint) and only lib/tone.ts changes it,
   * as one piece, when a wallpaper or a Scene is more than half painted. Its glass carries the
   * protection fill of that tone (Light 62%, Dark 55%; src/app/tone.css), so its ink reads over
   * the hero's card and gutters, the dark and light tiles and every section. The one clear
   * moment: on home at rest at the top (data-clear), over the wallpaper's measured band, unless
   * that band is part light, part dark (data-tone-mix). Nothing here picks an ink.
   */
  useLayoutEffect(() => adoptTones(), []);
  // Round 25c (owner): the nav's tone is what is under it at this scroll, on every page (the
  // hero by its wallpaper, each section, header, desk and the footer by its declared tone).
  useEffect(() => watchNavBands(), []);
  // Pages without a Scene (legal pages, docs) read the system setting themselves.
  const systemReduced = useReducedMotion();
  const reduced = (sc?.reduced ?? false) || !!systemReduced;
  const [open, setOpen] = useState(false);
  const LAUNCHED = useLaunched();
  const price = usePrice();
  const path = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const hidden = false;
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
  // Docs stays marked on every guide, and on Changelog and Roadmap (round 25c, owner: the Docs
  // section's other two tabs).
  const current = (href: string) => href === path || (href === "/docs" && (path.startsWith("/docs/") || path === "/changelog" || path === "/roadmap"));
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
    // KD-293: while the menu is open, Tab goes round its entries and the button that closes it,
    // never on to the page behind; Escape hands the focus back to that button.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (sheet.current?.contains(document.activeElement)) toggle.current?.focus({ preventScroll: true });
        setOpen(false);
        return;
      }
      if (e.key !== "Tab" || !sheet.current || !toggle.current) return;
      const stops = [toggle.current, ...sheet.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")].filter((el) => el.getClientRects().length > 0);
      // On a wide screen the menu is hidden by CSS and can still be open in state: leave Tab alone.
      if (stops.length < 2) return;
      const i = stops.indexOf(document.activeElement as HTMLElement);
      const to = i < 0 ? (e.shiftKey ? stops.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length;
      e.preventDefault();
      stops[to].focus();
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  // KD-293: on a low screen the sheet can end right under an entry and look complete, so its last
  // lines fade while there is more below (data-more, globals.css). Read after layout only.
  useEffect(() => {
    const el = scroller.current;
    if (!open || !el) return;
    const read = () => el.toggleAttribute("data-more", el.scrollHeight - el.scrollTop - el.clientHeight > 4);
    const ro = new ResizeObserver(read);
    ro.observe(el);
    el.addEventListener("scroll", read, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", read);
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
      {/* data-tone is the server's (constant, so React never writes it again): the boot script and
          lib/tone.ts own it from there. */}
      <nav
        aria-label="Site"
        data-tone={tone}
        data-tone-group="nav"
        suppressHydrationWarning
        data-clear={home ? "" : undefined}
        data-launched={LAUNCHED && path !== "/thanks" ? "" : undefined}
        className={`topnav pointer-events-auto mx-auto flex h-[52px] items-center gap-1 rounded-[18px] pl-1 pr-1.5 md:h-[60px] lg:grid lg:grid-cols-[1fr_auto_1fr] md:rounded-[20px] md:pl-3 md:pr-2 ${scrolled || !home ? "is-over-page" : ""}`}
      >
        <Link href={home ? "#top" : "/"} aria-label="Kaleo Dock home" className="max-lg:mr-auto flex h-11 items-center justify-self-start rounded-[12px] px-1.5 hover:bg-[var(--chip)]">
          <FanLockup fontSize={18} markSize={24} gap={8} plain tone="surface" intro />
        </Link>
        <NavLinks links={links} active={activeHref} ariaCurrent={ariaCurrent} reduced={reduced} />
        {path === "/thanks" ? (
          // Round 24 (Figma 641:46781): just bought, so no button here; the page has the download.
          <span className="ml-auto justify-self-end lg:ml-0" />
        ) : LAUNCHED ? (
          // Round 31 (Figma Trial actions "Nav" / "Phone nav", 687:62648): the Refund note (S), Buy
          // and Download free; phones keep Download free, Buy is in the menu. /download is the
          // download already: the Refund note and Buy (Figma 687:63206).
          <NavTrialActions download={path !== "/download"} />
        ) : (
          <LaunchButton
            icon={<span className="max-md:hidden" aria-hidden><KitMail16 className="block" /></span>}
            className="topnav-act btn-primary t-button ml-auto inline-flex h-10 shrink-0 items-center gap-2 justify-self-end rounded-[12px] px-2.5 max-md:text-[14px] max-[359px]:hidden lg:ml-0 md:h-11 md:rounded-[11px] md:px-3.5"
          />
        )}
        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          aria-label={open ? "Close the menu" : "Open the menu"}
          onClick={() => setOpen((o) => !o)}
          className="topnav-menu ml-1 grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--ink)] lg:hidden"
        >
          {open ? <KitClose20 /> : <KitMenu20 />}
        </button>
        {/* Round 18b: the parser's end of the nav. Until it is parsed the nav's contents stay
            hidden (globals.css), so a frame painted mid-parse never shows half a logo. */}
        <span className="nav-end" hidden />
      </nav>
      <AnimatePresence>
        {open && (
          // Round 25: the phone menu is its own floating surface, in the nav's tone (lib/tone.ts
          // writes both as one group), with its own protection fill (tone.css).
          <motion.div
            ref={sheet}
            data-tone={toneOf("nav") ?? tone}
            data-tone-group="nav"
            className="menu-sheet pointer-events-auto mx-auto mt-2 max-w-[calc(var(--site-max)+24px)] rounded-[22px] lg:hidden"
            initial={{ opacity: 0, y: reduced ? 0 : -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -6 }}
            transition={{ duration: reduced ? 0 : 0.16 }}
          >
            {/* KD-293: the entries scroll inside the sheet on a low screen (a phone held sideways, a
                laptop at 200 %); the sheet keeps its rim and its corners. */}
            <div ref={scroller} data-lenis-prevent className="menu-scroll px-2 py-2.5">
              {links.map((l) => (
                <Link key={l.label} href={l.href} scroll={!l.href.includes("#")} aria-current={ariaCurrent(l.href)} onClick={() => setOpen(false)} className="menu-link block rounded-[12px] p-3 text-[var(--menu-ink)] hover:bg-[var(--menu-chip)]">
                  {l.label}
                </Link>
              ))}
              {!LAUNCHED && (
                <LaunchButton onClick={() => setOpen(false)} className="menu-link block w-full rounded-[12px] p-3 text-left text-[var(--menu-ink)] hover:bg-[var(--menu-chip)]" />
              )}
              {LAUNCHED && path !== "/thanks" && path !== "/download" && (
                // KD-269 (round 2E): with large text the bar has no room for Download free (globals.css,
                // .topnav-act), so the menu has it too on phones.
                <Link href="/download" onClick={() => setOpen(false)} className="menu-link block rounded-[12px] p-3 text-[var(--menu-ink)] hover:bg-[var(--menu-chip)] md:hidden">
                  Download free
                </Link>
              )}
              {LAUNCHED && path !== "/thanks" && (
                // Round 31 (Figma "Phone nav": Buy lives in the menu sheet), with its Refund note.
                <div className="menu-buy flex items-center justify-between gap-3 p-3 md:hidden">
                  <BuyButton theme="surface" onOpened={() => setOpen(false)} className="lw-site-btn t-button ta-btn is-s">
                    Buy, {price.amountText}
                  </BuyButton>
                  <RefundNote size="S" className="text-[var(--menu-ink-2)]" />
                </div>
              )}
              <div className="menu-more flex gap-1 pt-1">
                {more.map((l) => (
                  <Link key={l.label} href={l.href} aria-current={current(l.href) ? "page" : undefined} onClick={() => setOpen(false)} className="t-nav rounded-[12px] px-3 py-2.5 text-[var(--menu-ink-2)] hover:bg-[var(--menu-chip)]">
                    {l.label}
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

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

