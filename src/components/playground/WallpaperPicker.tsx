"use client";

import { POPOVER_GAP } from "@/lib/trayHeight";
import { measureSoon } from "@/lib/heroLegibility";
import { ArrowCounterclockwise16Regular, ArrowRight16Regular, Checkmark12Filled, ChevronLeft16Regular, ChevronRight16Regular } from "@fluentui/react-icons";
import { motion, useIsPresent, useMotionValue } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useGallery } from "@/components/sections/wallpapers/WallpaperProvider";
import { isOwnWallpaper, useSystemDark, pickWallpaper, resetWallpaper, useScenePick, wallpaperSrc, warmWallpaper } from "@/lib/customWallpaper";
import { ThumbImg } from "@/components/sections/wallpapers/ThumbImg";
import { heroDockLift } from "@/lib/heroFrame";
import { SCENE_BY_ID, type SceneId } from "@/lib/scenes";
import { useMedia, useScene, useSceneFlags } from "@/lib/state";
import { GENERIC_CATEGORIES, visible, type Wallpaper, type WallpaperCategory } from "@/lib/wallpapers";

/**
 * The wallpaper picker that rises from the dock's wallpaper button.
 *
 * - One glass layer (a single backdrop blur on the panel; thumbnails are plain
 *   images), rendered next to the page so its blur sees the wallpaper, not the
 *   dock. Anchored above the button; it follows the dock's lift by transform.
 * - Chips on top: the Scene on screen's own set first, then the kinds (Windows classics included). Only
 *   the open chip's thumbnails mount, and they load lazily.
 * - Clicking a thumbnail puts it on the Scene on screen (the store crossfades
 *   the hero, 400ms) and it stays open, so you can try a few. Pointing at or
 *   focusing a thumbnail fetches its full image ahead of the click; the WebGL
 *   canvas uploads the pick in the next frame (engine.queueUpload), so it shows
 *   at once. It closes on an outside click, Esc, or when Edit opens.
 * - Arrow keys move between thumbnails, Enter applies, Esc closes. Opened from
 *   the keyboard, focus moves in; closing puts it back on the button.
 * - Under 640px wide it's a bottom sheet.
 */

const PANEL_W = 472;
/** Round 25: the same gap from the dock's glass as every other panel the dock opens. */
const GAP = POPOVER_GAP;
/** Round 24b (owner): the panel keeps at least 16px from the viewport's edges. */
const EDGE = 16;

export type PickerPos = { left?: number; right?: number; bottom?: number; /** Round 16: a dock on the top edge opens the picker below it. */ top?: number; originX: string; lift: number; host: HTMLElement };

/** Where the panel goes, against the button (read on click and on resize, never while scrolling). */
export function placePicker(anchor: HTMLElement, vertical: boolean): PickerPos {
  // Inside .experience, so the panel gets the Scene's colours; fixed, so it sits over everything.
  const host = anchor.closest<HTMLElement>(".experience") ?? document.body;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const bar = anchor.closest<HTMLElement>("[role=toolbar]") ?? anchor;
  const b = anchor.getBoundingClientRect();
  const d = bar.getBoundingClientRect();
  const w = Math.min(PANEL_W, vw - 2 * EDGE);
  const lift = heroDockLift.get();
  if (vertical) {
    const bottom = Math.max(EDGE, vh - b.bottom);
    if (d.left < vw / 2) return { left: d.right + GAP, bottom, originX: "0%", lift, host };
    return { right: vw - d.left + GAP, bottom, originX: "100%", lift, host };
  }
  const cx = b.left + b.width / 2;
  const left = Math.min(Math.max(EDGE, cx - w / 2), vw - EDGE - w);
  // Round 16: a dock on the top edge (its middle above the screen's middle) opens it below.
  if (d.top + d.height / 2 < vh / 2) return { left, top: d.bottom + GAP, originX: `${((cx - left) / w) * 100}%`, lift, host };
  return { left, bottom: vh - d.top + GAP, originX: `${((cx - left) / w) * 100}%`, lift, host };
}

export function WallpaperPicker({
  id,
  anchor,
  at,
  vertical,
  focusOnOpen,
  arrive,
  onClose,
}: {
  id: string;
  anchor: RefObject<HTMLButtonElement | null>;
  /** placePicker() at click time. */
  at: PickerPos;
  vertical: boolean;
  focusOnOpen: boolean;
  /** Opened for a pick made elsewhere (teaser, /wallpapers): its set opens and its thumbnail is highlighted. */
  arrive?: string;
  onClose: (refocus: boolean) => void;
}) {
  const { scene, reduced } = useScene();
  const sheet = useMedia("(max-width: 639px)");
  // Round 15: the panel takes the ink of the wallpaper behind it (heroLegibility.ts).
  useEffect(() => measureSoon(), []);
  const gallery = useGallery();
  const pick = useScenePick(scene.id);
  // Re-renders when the system's dark mode changes the Desktop's own (round 17).
  useSystemDark();
  const panel = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(at);
  const host = pos.host;
  /** The dock's hero lift when the panel was placed; it then follows changes by transform. */
  const liftAtOpen = useRef(at.lift);
  const followY = useMotionValue(0);
  const present = useIsPresent();

  // Chips: this Scene's own set (when it has one), then the Desktop set (round 17: Four
  // petals and its dark pair, first on your desktop), then the kinds.
  const sceneSet = scene.id !== "desktop" && visible(gallery[scene.id as WallpaperCategory]).length ? (scene.id as WallpaperCategory) : null;
  const desktopSet = visible(gallery.desktop).length ? [{ id: "desktop" as WallpaperCategory, label: "Desktop" }] : [];
  const chips: { id: WallpaperCategory; label: string; dot?: string }[] = [
    ...(sceneSet ? [{ id: sceneSet, label: scene.name, dot: scene.accent }] : []),
    ...desktopSet,
    ...GENERIC_CATEGORIES.filter((c) => visible(gallery[c.id]).length),
  ];
  // What the Scene wears: its pick, else its own wallpaper (marked in its set).
  const own = (gallery[sceneSet ?? "desktop"] ?? []).find((w) => isOwnWallpaper(scene.id, w)) ?? null;
  const wearing = pick?.id ?? own?.id ?? null;
  const pickCat = arrive ? (arrive.split("/")[0] as WallpaperCategory) : wearing ? (wearing.split("/")[0] as WallpaperCategory) : null;
  const [chosen, setCat] = useState<WallpaperCategory>(() => (pickCat && chips.some((c) => c.id === pickCat) ? pickCat : (chips[0]?.id ?? "abstract")));
  // A Scene switch while open can take away the Scene chip that was open.
  const cat = chips.some((c) => c.id === chosen) ? chosen : (chips[0]?.id ?? "abstract");
  const items = visible(gallery[cat]);
  const cols = sheet ? 2 : 3;

  // Placed against the button on click (by the button) and again on resize.
  useEffect(() => {
    const el = anchor.current;
    if (!el) return;
    const update = () => {
      const p = placePicker(el, vertical);
      liftAtOpen.current = p.lift;
      followY.set(0);
      setPos(p);
    };
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [anchor, vertical, followY]);

  // Outside click and Esc close it.
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (panel.current?.contains(t) || anchor.current?.contains(t)) return;
      onClose(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose(true);
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [anchor, onClose]);

  // Opened for a pick made elsewhere: its chip and thumbnail scroll into view (inside the
  // panel only) and the thumbnail pulses once.
  useEffect(() => {
    if (!arrive) return;
    const t = window.setTimeout(() => {
      const root = panel.current;
      const thumb = root?.querySelector<HTMLElement>(`[data-thumb][data-id="${CSS.escape(arrive)}"]`);
      const chip = root?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
      for (const el of [chip, thumb]) el?.scrollIntoView({ block: "nearest", inline: "nearest" });
      thumb?.classList.add("is-arrived");
    }, 60);
    return () => window.clearTimeout(t);
  }, [arrive]);

  // Opened from the keyboard: focus the wallpaper on screen, or the first one.
  useEffect(() => {
    if (!focusOnOpen) return;
    const t = window.setTimeout(() => {
      panel.current?.querySelector<HTMLElement>("[data-thumb][tabindex='0']")?.focus({ preventScroll: true });
    }, 30);
    return () => window.clearTimeout(t);
  }, [focusOnOpen]);

  // The dock may rise or settle (the hero's frame) while the panel is open: follow it by transform.
  useEffect(() => heroDockLift.on("change", (h) => followY.set(liftAtOpen.current - h)), [followY]);

  const onChipKey = (e: KeyboardEvent, i: number) => {
    const n = chips.length;
    const to = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    setCat(chips[to].id);
    panel.current?.querySelectorAll<HTMLElement>("[role=tab]")[to]?.focus();
  };

  const body = (
    <>
      <div className="flex min-h-9 items-center justify-between gap-3 pl-1">
        <div className="min-w-0">
          <p id={`${id}-title`} className="font-display text-[15px] font-medium leading-[18px] tracking-[-0.01em]">
            Wallpaper
          </p>
          <p className="truncate text-[12px] leading-[16px] text-[var(--wpk-ink-2)]">{scene.id === "desktop" ? "For your desktop" : `For the ${scene.name} Scene`}</p>
        </div>
        {pick && (
          <button type="button" onClick={() => resetWallpaper(scene.id)} className="wpk-reset flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] px-2.5 text-[12.5px] font-semibold">
            <ArrowCounterclockwise16Regular aria-hidden style={{ width: 14, height: 14 }} />
            {scene.id === "desktop" ? "Use the default" : "Use the Scene’s own"}
          </button>
        )}
      </div>

      <ChipRow sheet={sheet}>
        {chips.map((c, i) => {
          const on = c.id === cat;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`${id}-grid`}
              tabIndex={on ? 0 : -1}
              onClick={() => setCat(c.id)}
              onKeyDown={(e) => onChipKey(e, i)}
              className={`wpk-chip flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[8px] px-2.5 text-[12.5px] font-semibold ${on ? "is-on" : ""}`}
            >
              {c.dot && <span className="wpk-dot h-1.5 w-1.5 rounded-full" style={{ background: c.dot }} aria-hidden />}
              {c.label}
            </button>
          );
        })}
      </ChipRow>

      <Grid key={cat} id={`${id}-grid`} items={items} cols={cols} scene={scene.id} current={wearing} />

      {/* The full gallery, opened on the Scene on screen. Quiet: a small text link under the grid. */}
      <div className="mt-2 flex justify-end">
        <Link
          href={scene.id === "desktop" ? "/wallpapers" : `/wallpapers?for=${scene.id}`}
          className="wpk-all inline-flex h-7 items-center gap-1 rounded-[8px] px-2 text-[12.5px] font-semibold text-[var(--wpk-ink-2)] hover:text-[var(--ink)]"
        >
          See all wallpapers
          <ArrowRight16Regular aria-hidden style={{ width: 14, height: 14 }} />
        </Link>
      </div>
    </>
  );

  // While it animates out, nothing in it takes clicks.
  const panelCls = `wpk-panel ${present ? "pointer-events-auto" : "pointer-events-none"}`;
  const content = sheet ? (
    <div className={`fixed inset-0 z-[60] ${present ? "" : "pointer-events-none"}`}>
      <motion.div
        className="wpk-scrim absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduced ? 0 : 0.2 }}
        aria-hidden
      />
      <motion.div
        ref={panel}
        id={id}
        role="dialog"
        aria-modal="false"
        aria-labelledby={`${id}-title`}
        className={`${panelCls} absolute inset-x-0 bottom-0 rounded-t-[16px] px-4 pt-3`}
        style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}
        initial={reduced ? { opacity: 0 } : { y: "100%" }}
        animate={reduced ? { opacity: 1 } : { y: 0 }}
        exit={reduced ? { opacity: 0 } : { y: "100%", transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
        transition={reduced ? { duration: 0.12 } : { type: "spring", stiffness: 420, damping: 40 }}
      >
        <span className="wpk-grip mx-auto mb-2 block h-1 w-9 rounded-full" aria-hidden />
        {body}
      </motion.div>
    </div>
  ) : (
    <motion.div className="pointer-events-none fixed z-[60]" style={{ left: pos.left, right: pos.right, bottom: pos.bottom, top: pos.top, width: Math.min(PANEL_W, window.innerWidth - 2 * EDGE), y: followY }}>
      <motion.div
        ref={panel}
        id={id}
        role="dialog"
        aria-modal="false"
        aria-labelledby={`${id}-title`}
        className={`${panelCls} rounded-[16px] p-3`}
        style={{ originX: pos.originX, originY: pos.top !== undefined ? "0%" : "100%" }}
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98, transition: { duration: 0.14 } }}
        transition={reduced ? { duration: 0.12 } : { type: "spring", stiffness: 460, damping: 34, mass: 0.8 }}
      >
        {body}
      </motion.div>
    </motion.div>
  );

  return createPortal(content, host);
}

/** The thumbnails of one kind: a roving tab stop, arrow keys between them, Enter (or a click) applies. */
function Grid({ id, items, cols, scene, current }: { id: string; items: Wallpaper[]; cols: number; scene: SceneId; current: string | null }) {
  const start = Math.max(0, items.findIndex((w) => w.id === current));
  const [focus, setFocus] = useState(start);
  const { setScene } = useSceneFlags();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (to: number) => {
    const i = Math.max(0, Math.min(items.length - 1, to));
    setFocus(i);
    refs.current[i]?.focus();
  };
  const onKey = (e: KeyboardEvent, i: number) => {
    const to =
      e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "ArrowDown" ? i + cols : e.key === "ArrowUp" ? i - cols : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    if (to < 0 || to >= items.length) return;
    move(to);
  };
  const sceneName = scene === "desktop" ? "your desktop" : `the ${SCENE_BY_ID[scene].name} Scene`;
  return (
    <ul id={id} role="list" aria-label="Wallpapers" className="wpk-grid mt-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {items.map((w, i) => {
        const on = w.id === current;
        return (
          <li key={w.id} className="min-w-0">
            <button
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              data-thumb
              data-id={w.id}
              tabIndex={i === focus ? 0 : -1}
              aria-pressed={on}
              aria-label={`${w.name}${w.pair ? `, the ${w.pair} one of a pair` : ""}: use on ${sceneName}`}
              onFocus={() => {
                setFocus(i);
                warmWallpaper(wallpaperSrc(w));
              }}
              onPointerEnter={() => warmWallpaper(wallpaperSrc(w))}
              onKeyDown={(e) => onKey(e, i)}
              onClick={() => {
                pickWallpaper(scene, w);
                // A user choice for this Scene: also holds the phones-only Scene loop for a while.
                setScene(scene);
              }}
              className="wpk-thumb group relative block w-full rounded-[8px]"
            >
              <span className="block aspect-[16/10] overflow-hidden rounded-[8px]">
                <ThumbImg src={w.thumb} avif={w.thumbAvif} alt={w.alt ?? ""} width={480} height={300} loading="lazy" decoding="async" className="block h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.05]" />
              </span>
              {/* Round 17: one of a light and dark pair (Four petals), labelled as the pair. */}
              {w.pair && (
                <span className="wpk-pair absolute bottom-1.5 left-1.5 rounded-[6px] px-1.5 py-0.5 text-[10.5px] font-semibold leading-[13px]" aria-hidden>
                  {w.pair === "dark" ? "Dark pair" : "Light pair"}
                </span>
              )}
              {on && (
                <span className="wpk-check absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full" aria-hidden>
                  <Checkmark12Filled style={{ width: 11, height: 11 }} />
                </span>
              )}
            </button>
            <p className="mt-1.5 truncate px-0.5 text-[11.5px] font-medium leading-[15px] text-[var(--wpk-ink-2)]">{w.name}</p>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Round 24b (owner): the kinds of wallpaper in one row that scrolls sideways, with a fade at
 * an edge that has more to show and an arrow that scrolls there. Scroll position and sizes
 * come from the scroll event and a ResizeObserver, never read per frame.
 */
function ChipRow({ sheet, children }: { sheet: boolean; children: React.ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const read = () => {
      const left = el.scrollLeft > 2;
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
      setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
    };
    read();
    el.addEventListener("scroll", read, { passive: true });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", read);
      ro.disconnect();
    };
  }, []);
  const go = (dir: 1 | -1) => {
    const el = row.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.6, behavior: "smooth" });
  };
  return (
    <div className={`wpk-chips-wrap relative mt-2.5 ${sheet ? "-mx-4" : "-mx-1"}`} data-more-left={more.left || undefined} data-more-right={more.right || undefined}>
      <div ref={row} role="tablist" aria-label="Wallpaper kinds" className={`wpk-chips flex gap-1 overflow-x-auto pb-0.5 ${sheet ? "px-4" : "px-1"}`}>
        {children}
      </div>
      {more.left && (
        <button type="button" tabIndex={-1} aria-hidden onClick={() => go(-1)} className="wpk-chips-arrow is-left">
          <ChevronLeft16Regular />
        </button>
      )}
      {more.right && (
        <button type="button" tabIndex={-1} aria-hidden onClick={() => go(1)} className="wpk-chips-arrow is-right">
          <ChevronRight16Regular />
        </button>
      )}
    </div>
  );
}
