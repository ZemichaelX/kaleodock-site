"use client";

/**
 * Small pieces shared by the faces in ./music, ./calendar, ./system,
 * ./productivity, ./gaming and ./streaming (round 16, faces B). Drawn from the
 * Figma components those widgets use (album art, slider, radio, app icon,
 * avatar, event bar). No spacing of their own beyond their fixed size: they sit
 * in the frame's Stack and Row. Everything is a <span> or SVG.
 */

import { useId, type CSSProperties, type ReactNode } from "react";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import { toneColor } from "../parts";
import { Text, type Tone } from "../WidgetFrame";

/**
 * Album art as Figma draws it (the "Art" frames in Music): a soft gradient
 * square, a sun, a hill and a band. `pal` is [sun, hill, band], from the
 * Figma ellipse fills. SVG, so the shapes clip to the square.
 */
export function Art({ d, pal, r }: { d: number; pal: readonly [string, string, string]; r?: number }) {
  const id = useId().replace(/:/g, "");
  const [sun, hill, band] = pal;
  return (
    <svg width={d} height={d} viewBox="0 0 64 64" style={{ display: "block", flexShrink: 0 }} aria-hidden>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={band} />
          <stop offset="1" stopColor={sun} />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <rect width="64" height="64" rx={((r ?? (d >= 88 ? 12 : 8)) * 64) / d} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect width="64" height="64" fill={`url(#${id}g)`} />
        <circle cx="44" cy="22" r="13.5" fill={sun} opacity="0.9" />
        <ellipse cx="30" cy="58" rx="48" ry="16" fill={hill} opacity="0.85" />
        <ellipse cx="34" cy="50" rx="41" ry="6" fill={band} opacity="0.7" />
      </g>
    </svg>
  );
}

/** Art palettes from the Figma Music frames: [sun, hill, band]. */
export const ART = {
  lowTide: ["#f7e3c4", "#2f6b5e", "#9cc9b8"],
  lowTide2: ["#9cc9b8", "#3e7d6e", "#f1c79e"],
  overpass: ["#c6f24e", "#0e3b33", "#5bae7e"],
  lanterns: ["#f6c26b", "#4a2140", "#c2643e"],
  orbit: ["#b9b4f2", "#1d1a4a", "#6a5fc9"],
  window: ["#bfe3e0", "#1f4a52", "#5fa7a0"],
  field: ["#dce3c3", "#3f5a43", "#9cb38a"],
  glasshouse: ["#f3c7c9", "#6b2f45", "#e58e8e"],
  ferry: ["#f29f7a", "#141c38", "#3a4f86"],
  static: ["#c9d4de", "#2b3846", "#7d93aa"],
  weekend: ["#f7d9a8", "#5a2e2a", "#e0864e"],
} as const satisfies Record<string, readonly [string, string, string]>;

/**
 * A slider: a 4 px track, the accent fill and a 16 px off-white knob (Figma
 * Slider in Volume, Brightness, Mini player). 16 tall, fills its row.
 */
export function Slider({ p, knob = true, tone = "accent" }: { p: number; knob?: boolean; tone?: Tone }) {
  const at = `${Math.round(Math.max(0, Math.min(1, p)) * 1000) / 10}%`;
  return (
    <span style={{ position: "relative", display: "block", flex: "1 1 0", minWidth: 0, width: "100%", height: 16, minHeight: 16, maxHeight: 16 }} aria-hidden>
      <span style={{ position: "absolute", left: 0, right: 0, top: 6, height: 4, borderRadius: 999, background: "var(--wf-track)" }} />
      <span style={{ position: "absolute", left: 0, top: 6, height: 4, width: at, borderRadius: 999, background: toneColor(tone) }} />
      {knob && <span style={{ ...KNOB, left: `clamp(0px, calc(${at} - 8px), calc(100% - 16px))` }} />}
    </span>
  );
}

const KNOB: CSSProperties = { position: "absolute", top: 0, width: 16, height: 16, borderRadius: 999, background: "#fbfaf7", boxShadow: "0 1px 3px rgb(22 24 27 / 0.25)" };

/** A radio, 18 px: a ring, with the accent dot when on (Audio output). */
export function Radio({ on }: { on?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" style={{ display: "block", flexShrink: 0 }} aria-hidden>
      <circle cx="9" cy="9" r="8.25" fill="none" stroke={on ? "var(--wf-mark)" : "var(--wf-ink-3)"} strokeWidth="1.5" />
      {on && <circle cx="9" cy="9" r="4" fill="var(--wf-mark)" />}
    </svg>
  );
}

/** An app's own icon from public/icons (owner supplied), at 16 or 20 px. */
export function AppIcon({ app, d = 20 }: { app: string; d?: 16 | 20 | 24 | 28 | 32 | 40 }) {
  // eslint-disable-next-line @next/next/no-img-element -- a tiny local SVG app icon
  return <img src={`/icons/${app}.svg`} alt="" aria-hidden width={d} height={d} style={{ display: "block", flexShrink: 0 }} loading="lazy" decoding="async" draggable={false} />;
}

/** Spotify's mark (Simple Icons, CC0, public/logos), as a header icon. */
export function SpotifyIcon({ className }: { className?: string }) {
  return <BrandLogo brand="Spotify" className={className ?? "h-4 w-4"} />;
}

/** Twitch's mark (public/logos), as a header icon. */
export function TwitchIcon({ className }: { className?: string }) {
  return <BrandLogo brand="Twitch" className={className ?? "h-4 w-4"} />;
}

/** Initials in a circle at a size the frame's Avatar doesn't draw (32, 40): the text is a Title or a Label. */
export function Initials({ i, d }: { i: string; d: 32 | 40 }) {
  return (
    <span className="wf-avatar" style={{ width: d, height: d }} aria-hidden>
      <Text kind={d === 40 ? "title" : "label"} tone="primary">
        {i}
      </Text>
    </span>
  );
}

/** An event's colour bar, 3 or 4 wide, as tall as the row it leads (Calendar). */
export function EventBar({ w = 4, muted, h }: { w?: 3 | 4; muted?: boolean; h?: number }) {
  return <span style={{ display: "block", flexShrink: 0, alignSelf: h ? undefined : "stretch", width: w, height: h, borderRadius: 999, background: muted ? "var(--wf-track)" : "var(--wf-mark)" }} aria-hidden />;
}

/** A thin vertical rule between two columns (Calendar - Today M). */
export function Rule() {
  return <span style={{ display: "block", flexShrink: 0, alignSelf: "stretch", width: 1, background: "var(--wf-line)" }} aria-hidden />;
}

/** A tile-sized box that holds an icon centred (an app tile, a scene tile). */
export function Glyph({ children, tone = "secondary" }: { children?: ReactNode; tone?: Tone }) {
  return (
    <span style={{ display: "grid", flexShrink: 0, placeItems: "center", width: 16, height: 16, color: toneColor(tone) }} aria-hidden>
      {children}
    </span>
  );
}

/** Wi-Fi signal: four rising bars, `n` of them lit. */
export function Signal({ n, d = 18, tone = "accent" }: { n: number; d?: 18 | 22; tone?: "accent" | "ink" }) {
  const w = d === 22 ? 4 : 3;
  const gap = (d - 4 * w) / 3;
  return (
    <svg width={d} height={d} viewBox={`0 0 ${d} ${d}`} style={{ display: "block", flexShrink: 0 }} aria-hidden>
      {[0.33, 0.55, 0.77, 1].map((h, i) => (
        <rect key={i} x={i * (w + gap)} y={d - d * h} width={w} height={d * h} rx="1" fill={i < n ? (tone === "accent" ? "var(--wf-mark)" : "var(--wf-ink)") : "var(--wf-track)"} />
      ))}
    </svg>
  );
}

/**
 * A game's key art as Figma draws it (Gaming "Art" frames): a two-stop sky, a
 * sun and a ridge of mountains. `pal` is [sky top, sky bottom, sun, ridge].
 * Fills its box (width 100% unless `w`), cropped like a cover image.
 */
export function Scene({ pal, h, w, r = 8 }: { pal: readonly [string, string, string, string]; h: number; w?: number; r?: number }) {
  const id = useId().replace(/:/g, "");
  const [top, bottom, sun, ridge] = pal;
  return (
    <svg width={w ?? "100%"} height={h} viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" style={{ display: "block", flexShrink: 0, borderRadius: r }} aria-hidden>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="160" height="90" fill={`url(#${id}s)`} />
      <circle cx="112" cy="40" r="15" fill={sun} opacity="0.85" />
      <path d="M0 70 L28 48 L50 62 L80 36 L104 58 L124 46 L160 66 V90 H0 Z" fill={ridge} />
      <path d="M0 80 L36 66 L70 76 L110 62 L160 78 V90 H0 Z" fill={ridge} opacity="0.7" />
    </svg>
  );
}

/** Key art palettes (Gaming), from the Figma art frames: [sky top, sky bottom, sun, ridge]. */
export const SCENE = {
  skyward: ["#f2a66a", "#f7d7a8", "#f7c98b", "#4a2a46"],
  hollow: ["#9cc4b4", "#d6e8de", "#b8d4c8", "#1f4a3e"],
  northbound: ["#7fb6d6", "#cfe7f1", "#9fd3e6", "#22324f"],
  ember: ["#e98a52", "#f6c48a", "#f6b46b", "#4a1f24"],
  shot: ["#aab6d6", "#dde3ee", "#eef1f7", "#2e3657"],
} as const satisfies Record<string, readonly [string, string, string, string]>;
