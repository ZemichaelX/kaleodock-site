"use client";

import { DESK_FRAME, SECTION_LIGHT, SectionHeader } from "@/components/sections/SectionHeader";
import { KitArrowLeftRight20 } from "@/components/icons/kitset/KitArrowLeftRight20";
import { KitBatteryHigh16 } from "@/components/icons/kitset/KitBatteryHigh16";
import { KitChevronUp16 } from "@/components/icons/kitset/KitChevronUp16";
import { KitSearch16 } from "@/components/icons/kitset/KitSearch16";
import { KitVolumeHigh16 } from "@/components/icons/kitset/KitVolumeHigh16";
import { KitWifi16 } from "@/components/icons/kitset/KitWifi16";
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { FanMark } from "@/components/brand/Fan";
import { Waveform, useMusic } from "@/components/hero/widgets";
import { IslandBig } from "@/components/hero/Island";
import { DesktopIcons } from "@/components/hero/desktopApps";
import { AppIcon, StartGlyph } from "@/components/icons";
import { CalendarM, CpuM, ClockS } from "@/components/sections/moods/widgets";
import { MOOD_TONE, moodTone, moodVars, moodWallId } from "@/components/sections/moods/tone";
import { DockFace } from "@/components/dock/DockFace";
import { DeskWallImg } from "@/components/sections/wallpapers/DeskWallImg";
import { BLUR } from "@/lib/paintedBlur";
import { useMinuteLive, useSceneFlags } from "@/lib/state";
import { SCENE_BY_ID, wallpaperCss, type AppId } from "@/lib/scenes";

/**
 * Before and after (Figma 144:4551 at 1440, 146:5973 at 390). One desktop
 * twice: on the left as Windows 11 ships it (the before painting, the desktop
 * icons, the stock taskbar), on the right with Kaleo Dock in the Chill Scene
 * (Chill's glass wallpaper, the Island, Calendar and CPU, the dock). The
 * divider is dragged (mouse, pen, touch, or the arrow keys on its range input)
 * and glides once on first view so it reads as draggable.
 *
 * The desk is drawn at its design size (1280 x 720; 358 x 520 on phones) and
 * scaled down only on narrower frames; wider frames lay it out at real size,
 * anchored like a desktop. Kaleo Dock's pieces sit in its half: the Island and
 * the icons follow the divider and fade out where the half is too narrow for
 * them, so the divider never cuts one in two. The dock (round 24b: the hero's,
 * dock/DockFace) spans the desk like the stock taskbar, and is uncovered with it.
 */
const WIDE = { w: 1280, h: 720 };
const SMALL = { w: 358, h: 520 };
/** Where the divider rests (Figma: 720 of 1280; 170 of 358 on phones). */
const START_WIDE = 56.25;
const START_SMALL = 47.5;

const I16: CSSProperties = { width: 16, height: 16 };
const CHILL = "chill" as const;

/** A pinned app on the stock taskbar: 40px, an underline when it is open. */
function Pin({ app, open = false, active = false }: { app: AppId; open?: boolean; active?: boolean }) {
  return (
    <span className={`relative flex h-10 w-10 flex-col items-center justify-center gap-0.5 rounded-[6px] ${active ? "bg-[rgb(250_250_252/0.55)]" : ""}`}>
      <AppIcon app={app} size={26} onDark={false} />
      {(open || active) && <span className={`absolute bottom-[2px] h-[3px] rounded-[1.5px] ${active ? "w-3.5 bg-[#2D62C9]" : "w-1.5 bg-[#737880]"}`} />}
    </span>
  );
}

/** The stock Windows 11 taskbar (Figma 135:2307): light, 48px, centred Start, Search and pins, the tray and clock on the right. */
function Windows11Taskbar({ small }: { small: boolean }) {
  const now = useMinuteLive();
  return (
    <div className="absolute inset-x-0 bottom-0 flex h-12 items-center border-t border-[rgb(26_26_31/0.1)] bg-[rgb(236_238_242/0.86)] px-3 text-[#16181B] backdrop-blur-[15px]">
      <div className="mx-auto flex items-center gap-1">
        <span className="grid h-10 w-10 place-items-center rounded-[6px]">
          <StartGlyph size={22} />
        </span>
        {small ? (
          <span className="grid h-10 w-8 place-items-center">
            <KitSearch16 style={I16} />
          </span>
        ) : (
          <span className="flex h-8 w-[170px] items-center gap-2 rounded-[16px] border border-[rgb(0_0_0/0.06)] bg-[rgb(250_250_252/0.7)] pl-3 pr-3.5">
            <KitSearch16 style={I16} />
            <span className="text-[12px] font-medium leading-4 text-[#2A2E33]">Search</span>
          </span>
        )}
        <Pin app="chrome" active />
        <Pin app="vscode" />
        <Pin app="spotify" open />
        {!small && (
          <>
            <Pin app="discord" />
            <Pin app="notion" />
            <Pin app="figma" />
          </>
        )}
      </div>
      {!small && (
        <div className="absolute right-3 flex items-center gap-2.5">
          <KitChevronUp16 style={I16} />
          <span className="flex items-center gap-2 rounded-[6px] px-2 py-1.5">
            <KitWifi16 style={I16} />
            <KitVolumeHigh16 style={I16} />
            <KitBatteryHigh16 style={I16} />
          </span>
          <span className="flex flex-col items-end text-[11px] font-medium leading-[14px] tracking-[0.01em] tabular-nums">
            <span>{now ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` : "21:27"}</span>
            <span>{now ? `${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}` : "5/12/2026"}</span>
          </span>
        </div>
      )}
    </div>
  );
}

/** The Island on phones: the cover and the waveform only (Figma 146:5973). */
function IslandCompact() {
  const m = useMusic();
  return (
    <span className="flex items-center gap-2.5 pl-1.5 pr-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/painted/hero/low-tide-study-s.webp" alt="" width={32} height={32} className="h-8 w-8 rounded-[10px] object-cover" />
      <Waveform bars={7} height={18} playing={m.playing} className="island-wave" />
    </span>
  );
}

/**
 * KD-014 (tester, round 2): the handle (44px, not scaled with the desk) sits on the divider at
 * half height, where the fourth icon is; 8px past the divider (Figma 146:5973), it covered the K
 * of "Kaleo Dock" at 390 and 360. 26 design px clears its 22px half at 360 (the desk drawn at
 * 0.92) and 390.
 */
const PHONE_ICONS_X = 26;
/** The phone icon column's own width (DesktopIcons compact, w-16). */
const PHONE_ICON_W = 64;

/** A piece of Kaleo Dock's half that follows the divider: centred in the half, faded where the half is too narrow for it. */
function useHalf(split: MotionValue<number>, deskW: number, itemW: number, anchor: "center" | "start" = "center", small = false) {
  const left = useTransform(split, (v) => {
    const x = (v / 100) * deskW;
    // KD-014: on phones the column starts PHONE_ICONS_X past the divider, clear of the handle.
    return anchor === "start" ? x + (small ? PHONE_ICONS_X : 16) : (x + deskW) / 2 - itemW / 2;
  });
  const opacity = useTransform(split, (v) => {
    const room = ((100 - v) / 100) * deskW - itemW;
    // Phones have little room: the pieces stay until they nearly touch the divider.
    return small ? Math.max(0, Math.min(1, room / 16)) : Math.max(0, Math.min(1, (room - 24) / 48));
  });
  return { x: left, opacity };
}

function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Kaleo Dock over the same desktop, in the Chill Scene. */
function KaleoDesk({ small, split, deskW }: { small: boolean; split: MotionValue<number>; deskW: number }) {
  const [island, islandW] = useWidth<HTMLDivElement>(small ? 82 : 202);
  const [stack, stackW] = useWidth<HTMLDivElement>(164);
  const icons = useHalf(split, deskW, small ? 72 : 92, "start", small);
  const isl = useHalf(split, deskW, islandW, "center", small);
  const st = useHalf(split, deskW, stackW, "center", small);
  const islandOpacity = useTransform(split, (v) => {
    const room = Math.max(0, Math.min(1, (((100 - v) / 100) * deskW - islandW - 20) / 40));
    if (!small) return room;
    // KD-014: on a phone the Island (pinned 11px from the right) and the icon column share the
    // top of the half; the Island shows only where the column leaves it room (at rest at 390 and
    // 360 it doesn't: 97px wide, it would sit 3px from "This PC", as before the column moved).
    const gap = deskW - 11 - islandW - ((v / 100) * deskW + PHONE_ICONS_X + PHONE_ICON_W);
    return Math.min(room, Math.max(0, Math.min(1, gap / 4)));
  });
  return (
    <div className={`pointer-events-none absolute inset-0 ${moodTone(CHILL)}`} style={moodVars(CHILL)}>
      <motion.div className="absolute left-0" style={{ x: icons.x, opacity: icons.opacity, top: small ? 16 : 60 }}>
        <DesktopIcons tone="light" compact={small} />
      </motion.div>
      {small ? (
        <>
          <motion.div ref={island} className="md-glass island-big md-island md-tone-light absolute right-[11px] top-[14px] flex h-11 items-center rounded-[22px]" style={{ opacity: islandOpacity }}>
            <IslandCompact />
          </motion.div>
          <motion.div ref={stack} className="absolute bottom-[78px] left-0" style={{ x: st.x, opacity: st.opacity }}>
            <ClockS />
          </motion.div>
        </>
      ) : (
        <>
          <motion.div ref={island} className="md-glass island-big md-island md-tone-light absolute left-0 top-6 flex h-11 items-center rounded-[22px] pl-1.5 pr-4 text-[13px]" style={{ x: isl.x, opacity: isl.opacity }}>
            <IslandBig scene={CHILL} />
          </motion.div>
          <div className="absolute right-10 top-24 flex flex-col gap-4">
            <CalendarM />
            <CpuM />
          </div>
        </>
      )}
      {/* Round 24b (C): the hero's dock, drawn for Chill (dock/DockFace). It spans the desk
          as the taskbar on the left does, so the divider uncovers it the same way. */}
      <DockFace scene={CHILL} width={deskW} ink={MOOD_TONE[CHILL].tone === "light" ? "dark" : "light"} />
    </div>
  );
}

/** A corner label on the frame ("Windows 11", "Kaleo Dock"), light clear glass. */
function Corner({ side, children }: { side: "left" | "right"; children: React.ReactNode }) {
  return (
    <span className={`ba-tag md-glass md-tone-light absolute top-5 flex items-center gap-1.5 rounded-[10px] py-1.5 pl-2.5 pr-3 ${side === "left" ? "left-5" : "right-5"}`}>
      {children}
    </span>
  );
}

export function BeforeAfter() {
  const box = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ w: 1280, h: 720 });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setFrame({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { reduced } = useSceneFlags();
  const touchedRef = useRef(false);
  const small = frame.w < 640;
  const START = small ? START_SMALL : START_WIDE;
  // The split lives in a motion value: the sweep and dragging move the clips and
  // the handle without re-rendering either side.
  const xv = useMotionValue(START_WIDE);
  const glide = useRef<ReturnType<typeof animate> | null>(null);
  // The resting place follows the layout (phone or desktop) until the visitor moves the divider.
  const startRef = useRef(START);
  useEffect(() => {
    startRef.current = START;
    if (!glide.current && !touchedRef.current) xv.set(START);
  }, [START, xv]);
  const clipBefore = useTransform(xv, (v) => `inset(0 ${100 - v}% 0 0)`);
  const clipAfter = useTransform(xv, (v) => `inset(0 0 0 ${v}%)`);
  const left = useTransform(xv, (v) => `${v}%`);
  const range = useRef<HTMLInputElement>(null);
  useMotionValueEvent(xv, "change", (v) => {
    if (!range.current) return;
    const n = String(Math.round(v));
    // KD-157: the slider says its value ("36 percent Windows 11"), written here as the value moves.
    // Round 1W: also when the input already holds it (a key moves the native value first, and an
    // early return here left the spoken text on the old value).
    const text = `${n} percent Windows 11`;
    if (range.current.value !== n) range.current.value = n;
    if (range.current.getAttribute("aria-valuetext") !== text) range.current.setAttribute("aria-valuetext", text);
  });
  const [touched, setTouched] = useState(false);

  /** Any input stops the intro sweep where it is and hands the divider over. */
  const takeOver = () => {
    glide.current?.stop();
    glide.current = null;
    touchedRef.current = true;
    setTouched(true);
  };

  // The first time it comes into view (40% of the frame), the handle glides once,
  // to about 30%, then 70%, and comes back to rest, so it reads as draggable; then
  // the divider is the visitor's. Any drag, key or focus stops it where it is.
  // Leaving the screen mid-sweep ends it at rest; reduced motion skips it.
  const swept = useRef(false);
  useEffect(() => {
    const el = box.current;
    if (!el || reduced || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        const s = startRef.current;
        if (!entry.isIntersecting) {
          if (glide.current) {
            glide.current.stop();
            glide.current = null;
            xv.set(s);
          }
          return;
        }
        if (swept.current || entry.intersectionRatio < 0.4) return;
        swept.current = true;
        // A short hold at each turn, so 30% and 70% show even on a frame that runs long.
        glide.current = animate(xv, [s, 30, 30, 70, 70, s], { duration: 2.8, ease: "easeInOut", times: [0, 0.27, 0.31, 0.7, 0.74, 1] });
        glide.current.then(() => (glide.current = null));
      },
      { threshold: [0, 0.2, 0.4, 0.6] },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      glide.current?.stop();
    };
  }, [reduced, xv]);

  // Dragging: the whole frame is the handle, for mouse, pen and touch. Vertical
  // swipes still scroll the page (touch-action: pan-y).
  const setFrom = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || !r.width) return;
    xv.set(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)));
  };
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    takeOver();
    e.currentTarget.setPointerCapture(e.pointerId);
    setFrom(e.clientX);
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) setFrom(e.clientX);
    else if (glide.current && e.pointerType === "mouse" && (e.movementX || e.movementY)) takeOver();
  };

  const desk = small ? SMALL : WIDE;
  // Drawn at the design size, scaled down only when the frame is narrower; wider frames lay out at real size.
  const deskW = Math.max(frame.w, desk.w);
  const scale = frame.w / deskW;
  const deskH = Math.round(frame.h / scale);
  const layer: CSSProperties = { width: deskW, height: deskH, transform: scale < 0.999 ? `scale(${scale})` : undefined };
  const before = small ? "/painted/before/desktop-phone.webp" : "/painted/before/desktop.webp";

  return (
    <section id="compare" className={SECTION_LIGHT} data-tone="light">
      <SectionHeader
        title="One desktop, before and after Kaleo Dock"
        wide
        center
        sub={
          <>
            <span className="md:hidden">Windows as it ships on the left, Kaleo Dock in the Chill Scene on the right. Drag to compare. Quit Kaleo Dock any time and the taskbar is back, even if it crashes.</span>
            <span className="max-md:hidden">
              Windows as it ships on the left. Kaleo Dock in the Chill Scene on the right: its wallpaper, the Island and widgets. Drag to compare. Quit Kaleo Dock any time and the taskbar is back, even if it crashes.
            </span>
          </>
        }
        className="md:[&_p]:max-w-[640px] md:[&_p]:mx-auto"
      />

      <div
        ref={box}
        data-btt-avoid
        className={`ba-frame relative aspect-[358/520] w-full cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-[20px] sm:aspect-[16/9] sm:rounded-[24px] ${DESK_FRAME}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onTouchStart={takeOver}
      >
        {/* Before: the painting Windows ships with, its icons and the stock taskbar. */}
        <motion.div className="absolute inset-0" style={{ clipPath: clipBefore }} aria-hidden>
          <div className="absolute inset-0" style={{ background: `url("${small ? BLUR.beforePhone : BLUR.before}") center / cover` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={before} alt="" decoding="async" loading="lazy" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
          </div>
          <div className="absolute left-0 top-0 origin-top-left" style={layer}>
            <div className="absolute" style={{ left: small ? 4 : 16, top: small ? 16 : 60 }}>
              <DesktopIcons compact={small} />
            </div>
            <Windows11Taskbar small={small} />
          </div>
        </motion.div>

        {/* After: the same desktop with Kaleo Dock, in the Chill Scene. */}
        <motion.div className="absolute inset-0" style={{ clipPath: clipAfter }} aria-hidden>
          {/* Round 17: Chill's own wallpaper (Apricot glass), the desk crop, over its placeholder. */}
          <span className="absolute inset-0" style={{ background: wallpaperCss(SCENE_BY_ID[CHILL], "blur") }} />
          <DeskWallImg id={moodWallId(CHILL)} className="absolute inset-0 h-full w-full" />
          <div className="absolute left-0 top-0 origin-top-left" style={layer}>
            <KaleoDesk small={small} split={xv} deskW={deskW} />
          </div>
        </motion.div>

        {/* The corner labels, in the desk's own scale so they keep their place beside the Island. */}
        <div className="pointer-events-none absolute left-0 top-0 z-[3] origin-top-left max-sm:hidden" style={layer} aria-hidden>
          <Corner side="left">
            <span className="md-label">Windows 11</span>
          </Corner>
          <Corner side="right">
            <FanMark size={16} variant="light" />
            <span className="md-label">Kaleo Dock</span>
          </Corner>
        </div>

        {/* Keyboard: a real range input, focusable but invisible; its focus ring shows on the handle. */}
        <input
          ref={range}
          type="range"
          min={0}
          max={100}
          defaultValue={START_WIDE}
          onChange={(e) => xv.set(Number(e.target.value))}
          onKeyDown={takeOver}
          onFocus={() => glide.current && takeOver()}
          aria-label="Divider between Windows 11 and Kaleo Dock"
          aria-valuetext={`${Math.round(START_WIDE)} percent Windows 11`}
          className="compare-input peer pointer-events-none absolute inset-0 h-full w-full opacity-0"
        />
        <motion.div className="compare-divider pointer-events-none absolute inset-y-0 z-[4] w-0.5 -translate-x-1/2 bg-[rgb(248_246_241/0.9)]" style={{ left }} aria-hidden>
          <span className="ba-tag compare-handle md-glass md-tone-light absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full">
            <KitArrowLeftRight20 style={{ width: 18, height: 18 }} />
          </span>
          {/* Until the first drag, a small hint under the handle. */}
          <span
            className={`ba-tag md-glass md-tone-light md-label absolute left-1/2 top-[calc(50%+30px)] hidden -translate-x-1/2 rounded-[10px] py-1.5 pl-2.5 pr-3 transition-opacity duration-300 sm:block ${touched ? "opacity-0" : "opacity-100"}`}
          >
            Drag
          </span>
        </motion.div>
      </div>
      <div className="t-label mt-4 flex justify-between text-[var(--page-ink)] sm:hidden" aria-hidden>
        <span>Windows 11</span>
        <span>Drag to compare</span>
        <span>Kaleo Dock</span>
      </div>
    </section>
  );
}
