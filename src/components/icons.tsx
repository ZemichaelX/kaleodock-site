"use client";

import {
  Code24Filled,
  DesignIdeas24Filled,
  Folder24Filled,
  Games24Filled,
  Globe24Filled,
  MusicNote224Filled,
  Notebook24Filled,
  Record24Filled,
  Chat24Filled,
  BookOpen24Filled,
  Grid24Filled,
} from "@fluentui/react-icons";
import type { ComponentType, SVGProps } from "react";
import { useId } from "react";
import type { AppId } from "@/lib/scenes";
import { useScene } from "@/lib/state";

/** Kaleo mark: three overlapping lenses, like a kaleidoscope turn. */
export function KaleoMark({ size = 24, className }: { size?: number; className?: string }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}-a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.95" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      {[0, 60, 120].map((r) => (
        <ellipse
          key={r}
          cx="16"
          cy="16"
          rx="6.2"
          ry="13"
          transform={`rotate(${r} 16 16)`}
          fill={`url(#${id}-a)`}
          fillOpacity="0.5"
          stroke="var(--accent)"
          strokeOpacity="0.9"
          strokeWidth="1.1"
        />
      ))}
      <circle cx="16" cy="16" r="2.4" fill="#FBF8F2" />
    </svg>
  );
}

/** Start: four rounded panes in the scene accent. */
export function StartGlyph({ size = 26 }: { size?: number }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7CC8F2" />
          <stop offset="1" stopColor="#2A7BD3" />
        </linearGradient>
      </defs>
      {[
        [1, 1],
        [14, 1],
        [1, 14],
        [14, 14],
      ].map(([x, y]) => (
        <rect key={`${x}${y}`} x={x} y={y} width="11" height="11" rx="2.4" fill={`url(#${id})`} />
      ))}
    </svg>
  );
}

/** File Explorer: a Fluent folder with a warm gradient. */
export function ExplorerGlyph({ size = 30 }: { size?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <span className="relative inline-flex" style={{ width: size, height: size }}>
      <svg width="0" height="0" className="absolute">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFD97A" />
            <stop offset="1" stopColor="#F0A92A" />
          </linearGradient>
        </defs>
      </svg>
      <Folder24Filled primaryFill={`url(#${id})`} style={{ width: size, height: size }} />
    </span>
  );
}

type Placeholder = {
  glyph: ComponentType<SVGProps<SVGSVGElement> & { primaryFill?: string }>;
  from: string;
  to: string;
  fg: string;
};

/** Tiles for apps without a logo file (Folio is made up, so it never has one). */
const PLACEHOLDERS: Partial<Record<AppId, Placeholder>> = {
  folio: { glyph: BookOpen24Filled, from: "#E9C98E", to: "#B9833F", fg: "#FFF7EA" },
  chrome: { glyph: Globe24Filled, from: "#F6D26A", to: "#E0553F", fg: "#FFF8EC" },
  vscode: { glyph: Code24Filled, from: "#45A6EA", to: "#1D5DAE", fg: "#F2F8FD" },
  spotify: { glyph: MusicNote224Filled, from: "#3FD574", to: "#15853F", fg: "#F1FBF4" },
  discord: { glyph: Chat24Filled, from: "#6E7BEA", to: "#5664D8", fg: "#F4F5FE" },
  steam: { glyph: Games24Filled, from: "#2E4664", to: "#141F2E", fg: "#DDE8F4" },
  obs: { glyph: Record24Filled, from: "#3B3B42", to: "#1C1C21", fg: "#F0EFF2" },
  notion: { glyph: Notebook24Filled, from: "#F7F4EE", to: "#D8D2C6", fg: "#24221F" },
  figma: { glyph: DesignIdeas24Filled, from: "#F47B57", to: "#D9452F", fg: "#FFF4EF" },
};
const GENERIC: Placeholder = { glyph: Grid24Filled, from: "#9AA3B2", to: "#5E6778", fg: "#F4F1EA" };

/**
 * App icon: the real logo from /public/icons (from svgl.app). On dark
 * backgrounds it switches to the light version of single-colour logos.
 * Apps without a logo get a neutral tile.
 */
export function AppIcon({ app, size = 44, onDark }: { app: AppId; size?: number; onDark?: boolean }) {
  const { icons, ink } = useScene();
  const dark = onDark ?? ink === "light";
  const file = (dark && icons[`${app}-on-dark`]) || icons[app];
  if (file) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/icons/${file}`}
        alt=""
        width={size}
        height={size}
        draggable={false}
        className="app-logo block select-none object-contain"
        style={{ width: size, height: size, padding: size * 0.06 }}
      />
    );
  }
  const p = PLACEHOLDERS[app] ?? GENERIC;
  const G = p.glyph;
  return (
    <span
      className="relative grid place-items-center select-none rounded-[12px]"
      style={{
        width: size,
        height: size,
        background: `linear-gradient(160deg, ${p.from}, ${p.to})`,
        boxShadow: "inset 0 1px 0 rgba(255,253,248,0.3), 0 1px 2px rgba(0,0,0,0.16)",
      }}
    >
      <G primaryFill={p.fg} style={{ width: size * 0.56, height: size * 0.56 }} />
    </span>
  );
}
