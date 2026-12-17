"use client";

import { KitChatSolid24 } from "@/components/icons/kitset/KitChatSolid24";
import { KitFolder24 } from "@/components/icons/kitset/KitFolder24";
import { KitGrid24 } from "@/components/icons/kitset/KitGrid24";
import { KitKanbanSolid24 } from "@/components/icons/kitset/KitKanbanSolid24";
import { KitMagicWandSolid24 } from "@/components/icons/kitset/KitMagicWandSolid24";
import { KitMusicSolid24 } from "@/components/icons/kitset/KitMusicSolid24";
import { KitNotebookSolid24 } from "@/components/icons/kitset/KitNotebookSolid24";
import { KitTerminal20 } from "@/components/icons/kitset/KitTerminal20";
import { KitBookOpen24 } from "@/components/icons/kitset/KitBookOpen24";
import { KitCode24 } from "@/components/icons/kitset/KitCode24";
import { KitGamepad24 } from "@/components/icons/kitset/KitGamepad24";
import { KitGlobe24 } from "@/components/icons/kitset/KitGlobe24";
import { KitRecordSolid24 } from "@/components/icons/kitset/KitRecordSolid24";
import type { ComponentType, SVGProps } from "react";
import { useId } from "react";
import type { AppId } from "@/lib/scenes";
import { useIconSet, useScene } from "@/lib/state";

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

/** File Explorer: Kitset's folder with a warm gradient. */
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
      <KitFolder24 primaryFill={`url(#${id})`} style={{ width: size, height: size }} />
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
  folio: { glyph: KitBookOpen24, from: "#E9C98E", to: "#B9833F", fg: "#FFF7EA" },
  chrome: { glyph: KitGlobe24, from: "#F6D26A", to: "#E0553F", fg: "#FFF8EC" },
  vscode: { glyph: KitCode24, from: "#45A6EA", to: "#1D5DAE", fg: "#F2F8FD" },
  spotify: { glyph: KitMusicSolid24, from: "#3FD574", to: "#15853F", fg: "#F1FBF4" },
  discord: { glyph: KitChatSolid24, from: "#6E7BEA", to: "#5664D8", fg: "#F4F5FE" },
  steam: { glyph: KitGamepad24, from: "#2E4664", to: "#141F2E", fg: "#DDE8F4" },
  obs: { glyph: KitRecordSolid24, from: "#3B3B42", to: "#1C1C21", fg: "#F0EFF2" },
  notion: { glyph: KitNotebookSolid24, from: "#F7F4EE", to: "#D8D2C6", fg: "#24221F" },
  figma: { glyph: KitMagicWandSolid24, from: "#F47B57", to: "#D9452F", fg: "#FFF4EF" },
  terminal: { glyph: KitTerminal20, from: "#3A3F4B", to: "#16181F", fg: "#E9EEF5" },
  // Round 15: a deeper orange, so the off-white glyph holds 3:1 on the tile.
  pinwall: { glyph: KitKanbanSolid24, from: "#D9782B", to: "#B4501E", fg: "#FFF8EE" },
};
const GENERIC: Placeholder = { glyph: KitGrid24, from: "#9AA3B2", to: "#5E6778", fg: "#F4F1EA" };

/**
 * App icon: the real logo from /public/icons (from svgl.app). On dark
 * backgrounds it switches to the light version of single-colour logos.
 * Apps without a logo get a neutral tile.
 */
export function AppIcon({ app, size = 44, onDark }: { app: AppId; size?: number; onDark?: boolean }) {
  const { icons, ink } = useScene();
  return <AppLogo app={app} size={size} icons={icons} dark={onDark ?? ink === "light"} />;
}

/**
 * Round 24b (C): the same icon on a background the caller knows (the docks drawn for a
 * Scene, dock/DockFace). It reads only the icon set, never the Scene, so a Scene switch
 * does not re-render it.
 */
export function AppIconOn({ app, size = 44, dark }: { app: AppId; size?: number; dark: boolean }) {
  const icons = useIconSet();
  return <AppLogo app={app} size={size} icons={icons} dark={dark} />;
}

function AppLogo({ app, size, icons, dark }: { app: AppId; size: number; icons: Record<string, string>; dark: boolean }) {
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
