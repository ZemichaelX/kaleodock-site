"use client";

import {
  ArrowCounterclockwise16Regular,
  Edit16Regular,
  Pause16Filled,
  Search20Regular,
  WeatherPartlyCloudyNight20Regular,
} from "@fluentui/react-icons";
import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { usePageStill, useRefraction } from "@/components/glass/refraction";
import { AlbumArt, Waveform } from "@/components/hero/widgets";
import { StartGlyph } from "@/components/icons";
import { TrayBattery, TrayVolume, TrayWifi } from "@/components/trayIcons";
import { useReducedMotion } from "@/lib/state";
import { ALL_SCENES, SCENE_BY_ID, type SceneId, type WallVeil } from "@/lib/scenes";
import type { WallTone, Wallpaper } from "@/lib/wallpapers";
import { ThumbImg } from "@/components/sections/wallpapers/ThumbImg";

/**
 * The top of /wallpapers (Figma "Wallpapers" 234:143 / 235:360): the page is a
 * desktop. The wallpaper on screen fills it, with the Island, a glass card
 * (the title, the count line and "Apply to") and the dock over it, and a card
 * that names the wallpaper and puts it on the chosen Scene.
 *
 * - The wallpaper is the chosen Scene's pick, or a suggestion from the gallery
 *   while it has none. The full image fades in over its thumbnail.
 * - Glass tone (light or dark) and tint come from the measured tones of the
 *   wallpaper (scripts/wallpaper-tone.mjs), so the ink holds AA over any of them.
 * - Glass refracts (SVG displacement, Chromium) only while the page is still
 *   and the header is on screen; otherwise it is the CSS blur glass.
 * - The dock is a picture of the dock (aria-hidden, nothing in it is a control).
 */

export const targetName = (id: SceneId) => (id === "desktop" ? "Your desktop" : SCENE_BY_ID[id].name);
/** "on your desktop", "on Focus". */
export const onTargetLower = (id: SceneId) => (id === "desktop" ? "on your desktop" : `on ${SCENE_BY_ID[id].name}`);

type GlassTone = { tone: WallTone; veil: WallVeil };

/** Light glass with dark ink on a light wallpaper, dark glass with off-white ink on a dark one; more tint where it is busy. */
function Glass({
  tone,
  radius,
  live,
  className = "",
  style,
  children,
  ...rest
}: {
  tone: GlassTone;
  radius: number;
  live: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
} & Omit<HTMLAttributes<HTMLDivElement>, "className" | "style" | "children">) {
  const ref = useRef<HTMLDivElement>(null);
  const glass = useRefraction(ref, { radius, bevel: Math.min(18, radius), strength: 26, blur: 2, enabled: live });
  return (
    <div
      ref={ref}
      className={`wph-glass ${className}`}
      data-tone={tone.tone}
      data-veil={tone.veil}
      data-refract={glass.active ? "" : undefined}
      style={{ borderRadius: radius, ...glass.style, ...style }}
      {...rest}
    >
      {glass.filter}
      {children}
    </div>
  );
}

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const word = (n: number) => NUMBER_WORDS[n] ?? String(n);

export type HeaderCounts = { total: number; sets: number; kinds: number; sceneSets: number; scenes: number };

export function WallpaperHeader({
  counts,
  target,
  onTarget,
  shown,
  setLabel,
  inUse,
  own = false,
  onUse,
  onSee,
  onReset,
}: {
  counts: HeaderCounts;
  target: SceneId;
  onTarget: (t: SceneId) => void;
  /** The wallpaper on the header desktop: the target's pick, or a suggestion. */
  shown: Wallpaper | null;
  /** "Chill", "Windows classics": the set it comes from. */
  setLabel: string;
  /** True when `shown` is what the target wears (its pick, or its own wallpaper). */
  inUse: boolean;
  /** True when that is the target's own wallpaper (no pick): nothing to reset. */
  own?: boolean;
  onUse: () => void;
  onSee: () => void;
  onReset: () => void;
}) {
  const reduced = useReducedMotion();
  const box = useRef<HTMLElement>(null);
  // Refraction only while the header is on screen and the page is still.
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const el = box.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const still = usePageStill(220, onScreen);
  const live = onScreen && still;

  const look = shown?.look ?? shown?.topTone ?? "light";
  const card: GlassTone = { tone: look, veil: shown?.topTone && shown.topTone !== look ? "near" : (shown?.topVeil ?? "mid") };
  const top: GlassTone = { tone: shown?.topTone ?? look, veil: shown?.topVeil ?? "mid" };
  const bottom: GlassTone = { tone: shown?.tone ?? look, veil: shown?.veil ?? "mid" };
  const scene = SCENE_BY_ID[target];
  const accent = { "--wph-accent": target === "desktop" ? "var(--kd-accent-mark)" : scene.accent, "--wph-on-accent": target === "desktop" ? "var(--kd-accent-on-mark)" : scene.accentInk } as CSSProperties;

  const kindsLine = `${counts.total} wallpapers in ${counts.sets} sets: ${word(counts.kinds)} kinds, and ${counts.sceneSets === counts.scenes ? "one set for each Scene" : `${word(counts.sceneSets)} sets made for Scenes`}.`;
  const status = inUse ? `In use ${onTargetLower(target)}` : `${setLabel} set, ${shown?.look ?? shown?.tone ?? "light"} tone`;

  return (
    <header ref={box} className="wph" data-nav-tone={top.tone} style={{ ...accent, background: shown?.strip ?? "#B76A62" }} aria-labelledby="wph-title">
      <HeaderWallpaper w={shown} reduced={reduced} />

      <Glass tone={top} radius={22} live={live} className="wph-island max-md:hidden" aria-hidden>
        <AlbumArt track={0} size={32} radius={10} />
        <span className="flex flex-col whitespace-nowrap">
          <span className="t-title text-[var(--kd-ink-primary)]">Low Tide Study</span>
          <span className="t-caption text-[var(--kd-ink-secondary)]">Mara Ilse</span>
        </span>
        <span className="wph-wave" style={{ "--accent": "var(--wph-accent)" } as CSSProperties}>
          {/* Plays only while the header is on screen. */}
          <Waveform bars={7} height={16} playing={!reduced && onScreen} />
        </span>
      </Glass>

      <div className="wph-body">
        <Glass tone={card} radius={28} live={live} className="wph-card">
          <h1 id="wph-title" className="t-h2 text-[var(--kd-ink-primary)]">
            Every wallpaper.
          </h1>
          <p className="t-body text-[var(--kd-ink-secondary)]">
            {kindsLine}
            {" "}Choose where a wallpaper goes, then pick one. Each Scene keeps its own, here and on the desktop on the home page.
          </p>
          <ApplyTo target={target} onChoose={onTarget} />
          <p className="t-small text-[var(--kd-ink-secondary)] max-md:hidden">Live wallpapers are coming later.</p>
        </Glass>

        <div className="wph-foot">
          <Glass tone={bottom} radius={20} live={live} className="wph-now" aria-live="polite">
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="t-title truncate text-[var(--kd-ink-primary)]">{shown?.name ?? targetName(target)}</span>
              <span className="t-label truncate text-[var(--kd-ink-secondary)]">{status}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {inUse && !own && (
                <button type="button" onClick={onReset} className="wph-btn is-ghost" title={target === "desktop" ? "Use the default wallpaper" : `Use ${scene.name}’s own wallpaper`}>
                  <ArrowCounterclockwise16Regular aria-hidden />
                  <span className="max-[420px]:sr-only">{target === "desktop" ? "Use the default" : "Use its own"}</span>
                </button>
              )}
              {shown && (
                <button type="button" onClick={inUse ? onSee : onUse} className="wph-btn">
                  {inUse ? "See it on the desktop" : target === "desktop" ? "Use on my desktop" : `Use on ${scene.name}`}
                </button>
              )}
            </span>
          </Glass>
          <HeaderDock tone={bottom} live={live} thumb={shown?.thumb} />
        </div>
      </div>
    </header>
  );
}

/** The wallpaper: its thumbnail at once, the full image faded in over it once decoded. A change crossfades. */
function HeaderWallpaper({ w, reduced }: { w: Wallpaper | null; reduced: boolean }) {
  const [loaded, setLoaded] = useState<string | null>(null);
  if (!w) return null;
  return (
    <div className="wph-wall" aria-hidden>
      <ThumbImg key={w.thumb} src={w.thumb} avif={w.thumbAvif} alt="" className="wph-wall-img" />
      {/* The full size: the painted set's 1920 x 1200 WebP, or (round 17) the owner's 1920 AVIF and WebP. */}
      <ThumbImg
        key={w.full}
        src={w.full}
        avif={w.fullAvif}
        alt=""
        decoding="async"
        fetchPriority="high"
        ref={(el) => {
          if (el?.complete && el.naturalWidth && loaded !== w.full) setLoaded(w.full);
        }}
        onLoad={() => setLoaded(w.full)}
        className={`wph-wall-img wph-wall-full ${loaded === w.full ? "is-in" : ""} ${reduced ? "is-still" : ""}`}
      />
    </div>
  );
}

/** "Apply to": your desktop and the seven Scenes. A radio group: arrow keys move and choose. */
function ApplyTo({ target, onChoose }: { target: SceneId; onChoose: (t: SceneId) => void }) {
  const group = useRef<HTMLDivElement>(null);
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = ALL_SCENES.length;
    const to =
      e.key === "ArrowDown" || e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowUp" || e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    onChoose(ALL_SCENES[to].id);
    group.current?.querySelectorAll<HTMLElement>("[role=radio]")[to]?.focus();
  };
  return (
    <div className="flex flex-col gap-2.5">
      <p id="wph-apply" className="t-label text-[var(--kd-ink-secondary)]">
        Apply to
      </p>
      <div ref={group} role="radiogroup" aria-labelledby="wph-apply" className="flex flex-wrap gap-1.5">
        {ALL_SCENES.map((s, i) => {
          const on = s.id === target;
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => onChoose(s.id)}
              onKeyDown={(e) => onKey(e, i)}
              className="wph-chip t-label"
            >
              {s.id !== "desktop" && !on && <span className="h-[7px] w-[7px] shrink-0 rounded-full" style={{ background: s.accent }} aria-hidden />}
              {s.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The dock as a picture: the Start button, apps, three dock widgets, the tray, and the Wallpaper and Edit buttons. */
function HeaderDock({ tone, live, thumb }: { tone: GlassTone; live: boolean; thumb?: string }) {
  const apps: { file: string; wide?: true }[] = [{ file: "chrome" }, { file: "vscode", wide: true }, { file: "spotify" }, { file: "discord" }, { file: "figma", wide: true }, { file: "notion", wide: true }];
  return (
    <Glass tone={tone} radius={24} live={live} className="wph-dock" aria-hidden>
      <span className="wph-slot">
        <StartGlyph size={26} />
      </span>
      <span className="wph-slot max-md:hidden">
        <Search20Regular className="text-[var(--kd-ink-primary)]" />
      </span>
      {apps.map((a) => (
        <span key={a.file} className={`wph-slot ${a.wide ? "max-md:hidden" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- app logos, static SVGs */}
          <img src={`/icons/${a.file}.svg`} alt="" width={26} height={26} draggable={false} />
        </span>
      ))}
      <span className="wph-sep max-[1199px]:hidden" />
      <span className="wph-tile max-[1199px]:hidden">
        <svg width="28" height="28" viewBox="0 0 28 28" className="shrink-0">
          <circle cx="14" cy="14" r="11" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="3" />
          <circle cx="14" cy="14" r="11" fill="none" stroke="var(--wph-accent)" strokeWidth="3" strokeLinecap="round" strokeDasharray="69.1" strokeDashoffset="26" transform="rotate(-90 14 14)" />
        </svg>
        <span className="t-d-s tabular-nums text-[var(--kd-ink-primary)]">18:24</span>
      </span>
      <span className="wph-tile max-[1199px]:hidden">
        <AlbumArt track={0} size={28} radius={14} />
        <span className="flex flex-col whitespace-nowrap">
          <span className="t-label text-[var(--kd-ink-primary)]">Low Tide Study</span>
          <span className="t-caption text-[var(--kd-ink-secondary)]">Mara Ilse</span>
        </span>
        <Pause16Filled className="text-[var(--kd-ink-primary)]" />
      </span>
      {/* Figma's Weather dock chip: 8 in beside the 20 px glyph (round 25). */}
      <span className="wph-tile max-[1199px]:hidden" style={{ paddingLeft: 8 }}>
        <WeatherPartlyCloudyNight20Regular className="text-[var(--kd-ink-primary)]" />
        <span className="t-d-s text-[var(--kd-ink-primary)]">64°</span>
      </span>
      <span className="wph-sep max-lg:hidden" />
      <span className="wph-tray max-lg:hidden">
        <TrayWifi />
        <TrayVolume />
        <TrayBattery />
        <span className="flex flex-col items-end whitespace-nowrap">
          <span className="t-title tabular-nums text-[var(--kd-ink-primary)]">21:27</span>
          <span className="t-caption text-[var(--kd-ink-secondary)]">Sat 5 Dec</span>
        </span>
      </span>
      <span className="wph-sep" />
      <span className="wph-slot is-wall">
        {/* eslint-disable-next-line @next/next/no-img-element -- the wallpaper's own thumbnail, as the dock's Wallpaper button shows it */}
        {thumb && <img src={thumb} alt="" width={32} height={22} draggable={false} />}
      </span>
      <span className="wph-edit">
        <Edit16Regular />
        <span className="t-title max-md:hidden">Edit</span>
      </span>
    </Glass>
  );
}
