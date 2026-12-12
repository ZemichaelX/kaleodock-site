"use client";

import { ArrowCounterclockwise16Regular } from "@fluentui/react-icons";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { usePageStill, useRefraction } from "@/components/glass/refraction";
import { Waveform } from "@/components/hero/widgets";
import { DockFaceFluid } from "@/components/dock/DockFaceFluid";
import { useReducedMotion } from "@/lib/state";
import { ALL_SCENES, SCENE_BY_ID, type SceneId, type WallVeil } from "@/lib/scenes";
import type { WallTone, Wallpaper } from "@/lib/wallpapers";
import { ThumbImg } from "@/components/sections/wallpapers/ThumbImg";
import { writeTones } from "@/lib/tone";
import { SEL_GROUP } from "@/components/ui/Selected";
import { cropVars, gallerySubject, SUBJECT, type Box } from "@/lib/wallCrop";
import "@/components/sections/wallpapers/wallCrop.css";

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
 * - The dock is the hero's dock as a picture (DockFace, round 25): the chosen Scene's
 *   apps and widgets, the tray, and the wallpaper on screen in its tile. aria-hidden,
 *   nothing in it is a control.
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
  // Round 25 (docs/tone.md): the nav takes the tone of the wallpaper at the top of the page, as one
  // piece, in the commit that paints it (its protection fill holds it over the tiles below).
  useLayoutEffect(() => writeTones({ navTone: top.tone }), [top.tone]);
  const status = inUse ? `In use ${onTargetLower(target)}` : `${setLabel} set, ${shown?.look ?? shown?.tone ?? "light"} tone`;

  return (
    <header ref={box} className="wph" data-band="measured" style={{ ...accent, background: shown?.strip ?? "#B76A62" }} aria-labelledby="wph-title">
      <HeaderWallpaper w={shown} reduced={reduced} />

      <Glass tone={top} radius={22} live={live} className="wph-island max-md:hidden" aria-hidden>
        {/* Round 25 (owner): the song's real cover (Figma Island 728:113169), sharp at 3x; not the painted gradient. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- a 32px cover, sized here */}
        <img src="/painted/hero/low-tide-study-s.webp" alt="" width={32} height={32} className="h-8 w-8 shrink-0 rounded-[10px] object-cover" draggable={false} />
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
          {/* Round 25: the hero's own dock (DockFace), for the chosen Scene, with the wallpaper on screen in its tile. */}
          <div className="wph-dockrow" aria-hidden>
            <DockFaceFluid scene={target} ink={bottom.tone === "light" ? "dark" : "light"} thumb={shown?.thumb} bottom={0} />
          </div>
        </div>
      </div>
    </header>
  );
}

/** The thumbnail (16:10, cut from the owner's 16:9 file, centred) holds the same subject a little wider. */
function toThumb(b: Box): Box {
  const t = (x: number) => Math.round(((x - 0.05) / 0.9) * 1000) / 1000;
  return [t(b[0]), b[1], t(b[2]), b[3]];
}

/** The wallpaper: its thumbnail at once, the full image faded in over it once decoded. A change crossfades. */
function HeaderWallpaper({ w, reduced }: { w: Wallpaper | null; reduced: boolean }) {
  const [loaded, setLoaded] = useState<string | null>(null);
  if (!w) return null;
  // Round 25c (owner): the subject never sits under the header's UI; re-cropped per viewport (wallCrop.css).
  const sub = gallerySubject(w.thumb, w.full, w.wall);
  const own = w.wall ? SUBJECT[w.wall]?.wall : undefined;
  const thumbSub = own ? toThumb(own) : gallerySubject(w.thumb, w.thumb).box;
  return (
    <div className="wph-wall wcrop" aria-hidden>
      <ThumbImg key={w.thumb} src={w.thumb} avif={w.thumbAvif} alt="" className="wph-wall-img wcrop-img" style={cropVars(thumbSub, 1.6)} />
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
        style={cropVars(sub.box, sub.ar)}
        className={`wph-wall-img wcrop-img wph-wall-full ${loaded === w.full ? "is-in" : ""} ${reduced ? "is-still" : ""}`}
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
      <div ref={group} role="radiogroup" aria-labelledby="wph-apply" className={`${SEL_GROUP} flex flex-wrap gap-1.5`}>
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
