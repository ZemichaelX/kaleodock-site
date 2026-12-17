"use client";

import { KitArrowLeft16 } from "@/components/icons/kitset/KitArrowLeft16";
import { KitCheckboxBlank16 } from "@/components/icons/kitset/KitCheckboxBlank16";
import { KitChevronDown12 } from "@/components/icons/kitset/KitChevronDown12";
import { KitComment16 } from "@/components/icons/kitset/KitComment16";
import { KitFilter16 } from "@/components/icons/kitset/KitFilter16";
import { KitFont16 } from "@/components/icons/kitset/KitFont16";
import { KitGrid16 } from "@/components/icons/kitset/KitGrid16";
import { KitHeartSolid16 } from "@/components/icons/kitset/KitHeartSolid16";
import { KitInfo16 } from "@/components/icons/kitset/KitInfo16";
import { KitList16 } from "@/components/icons/kitset/KitList16";
import { KitLockOpen12 } from "@/components/icons/kitset/KitLockOpen12";
import { KitMoreHorizontal16 } from "@/components/icons/kitset/KitMoreHorizontal16";
import { KitShare16 } from "@/components/icons/kitset/KitShare16";
import { KitShuffle16 } from "@/components/icons/kitset/KitShuffle16";
import { KitText16 } from "@/components/icons/kitset/KitText16";
import { KitVolumeOff16 } from "@/components/icons/kitset/KitVolumeOff16";
import { KitAdd12 } from "@/components/icons/kitset/KitAdd12";
import { KitAdd16 } from "@/components/icons/kitset/KitAdd16";
import { KitArrowDown12 } from "@/components/icons/kitset/KitArrowDown12";
import { KitArrowRight16 } from "@/components/icons/kitset/KitArrowRight16";
import { KitArrowUp12 } from "@/components/icons/kitset/KitArrowUp12";
import { KitBookmark16 } from "@/components/icons/kitset/KitBookmark16";
import { KitChats16 } from "@/components/icons/kitset/KitChats16";
import { KitCheckCircle16 } from "@/components/icons/kitset/KitCheckCircle16";
import { KitChevronRight12 } from "@/components/icons/kitset/KitChevronRight12";
import { KitClock16 } from "@/components/icons/kitset/KitClock16";
import { KitClose16 } from "@/components/icons/kitset/KitClose16";
import { KitDownload16 } from "@/components/icons/kitset/KitDownload16";
import { KitEye16 } from "@/components/icons/kitset/KitEye16";
import { KitGamepad16 } from "@/components/icons/kitset/KitGamepad16";
import { KitHome16 } from "@/components/icons/kitset/KitHome16";
import { KitImage16 } from "@/components/icons/kitset/KitImage16";
import { KitLocationArrow16 } from "@/components/icons/kitset/KitLocationArrow16";
import { KitLock12 } from "@/components/icons/kitset/KitLock12";
import { KitMicrophone16 } from "@/components/icons/kitset/KitMicrophone16";
import { KitMinus16 } from "@/components/icons/kitset/KitMinus16";
import { KitMonitor16 } from "@/components/icons/kitset/KitMonitor16";
import { KitMoon16 } from "@/components/icons/kitset/KitMoon16";
import { KitNextSolid16 } from "@/components/icons/kitset/KitNextSolid16";
import { KitPauseSolid16 } from "@/components/icons/kitset/KitPauseSolid16";
import { KitPlaySolid16 } from "@/components/icons/kitset/KitPlaySolid16";
import { KitPreviousSolid16 } from "@/components/icons/kitset/KitPreviousSolid16";
import { KitRepeat16 } from "@/components/icons/kitset/KitRepeat16";
import { KitSearch16 } from "@/components/icons/kitset/KitSearch16";
import { KitSettings16 } from "@/components/icons/kitset/KitSettings16";
import { KitStar16 } from "@/components/icons/kitset/KitStar16";
import { KitVideo16 } from "@/components/icons/kitset/KitVideo16";
import { KitVolumeHigh16 } from "@/components/icons/kitset/KitVolumeHigh16";
import { useState, type CSSProperties, type ReactNode } from "react";
import { AppIcon } from "@/components/icons";
import { fmt, stream } from "@/lib/live";
import { useTick } from "@/lib/state";
import { QUEUE, music } from "@/lib/widgetState";
import { useMusic } from "./widgets";
import { Art, paintBanner, paintCover, paintGameFrame, paintWebcam, type Cover } from "./art";

/* ---------- Windows 11 title bar parts ---------- */

/** Minimise, maximise, close: 46 x 32, red close on hover. */
export function CaptionButtons({ className = "" }: { className?: string }) {
  return (
    <span className={`ml-auto flex h-8 shrink-0 self-start ${className}`} aria-hidden>
      {[KitMinus16, KitCheckboxBlank16, KitClose16].map((I, i) => (
        <span key={i} className={`caption-btn grid h-8 w-[46px] place-items-center ${i === 2 ? "is-close" : ""}`}>
          <I style={{ width: i === 1 ? 12 : 14, height: i === 1 ? 12 : 14 }} />
        </span>
      ))}
    </span>
  );
}

/** Thin overlay scrollbar, as Windows 11 draws it at rest. */
function Scrollbar({ top = "8%", size = "30%", tone = "dark", className = "" }: { top?: string; size?: string; tone?: "dark" | "light"; className?: string }) {
  return (
    <span className={`pointer-events-none absolute bottom-1 right-[3px] top-1 w-[3px] ${className}`} aria-hidden>
      <span className={`absolute w-full rounded-[2px] ${tone === "dark" ? "bg-[rgb(244_241_234/0.28)]" : "bg-[rgb(30_34_32/0.3)]"}`} style={{ top, height: size }} />
    </span>
  );
}

/* Per-app title bar content, left of the caption buttons. */

export function SteamTitle() {
  return (
    <span className="flex min-w-0 items-center gap-3 pl-2.5 text-[12px] text-[#B8BEC6]">
      <AppIcon app="steam" size={16} onDark />
      {["Steam", "View", "Friends", "Games", "Help"].map((m) => (
        <span key={m} className="hidden first:inline @min-[420px]/win:inline">
          {m}
        </span>
      ))}
    </span>
  );
}

export function ObsTitle() {
  return (
    <span className="flex min-w-0 items-center gap-2 pl-2.5 text-[12px] text-[#C9C8CF]">
      <AppIcon app="obs" size={16} onDark />
      <span className="truncate">OBS 30.2.3 - Profile: Streaming - Scenes: Saltline</span>
    </span>
  );
}

export function SpotifyTitle() {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2 pl-2.5 text-[#B3B3B3]">
      <KitMoreHorizontal16 />
      <KitArrowLeft16 className="hidden @min-[480px]/win:block" />
      <KitArrowRight16 className="hidden text-[#6A6A6A] @min-[480px]/win:block" />
      <span className="mx-auto flex min-w-0 items-center gap-2">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#1F1F1F] text-[#F4F4F2]">
          <KitHome16 style={{ width: 14, height: 14 }} />
        </span>
        <span className="flex h-6 min-w-0 items-center gap-1.5 rounded-[12px] bg-[#1F1F1F] px-2.5 text-[11.5px] text-[#9A9A9A] @min-[480px]/win:w-[220px]">
          <KitSearch16 style={{ width: 13, height: 13 }} className="shrink-0" />
          <span className="truncate">What do you want to play?</span>
        </span>
      </span>
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#2F6B5E] text-[11px] font-semibold text-[#EAF6F1]">I</span>
    </span>
  );
}

export function FolioTitle() {
  return (
    <span className="flex h-8 min-w-0 items-end gap-1 pl-2 text-[12px]">
      <span className="flex h-[26px] min-w-0 max-w-[230px] items-center gap-2 rounded-t-[8px] bg-[#241C15] px-2.5 text-[#E9DCC2]">
        <span className="h-3.5 w-2.5 shrink-0 rounded-[1px] bg-[linear-gradient(160deg,#6E2F24,#3A1712)] shadow-[inset_-1px_0_0_rgb(255_220_180/0.25)]" />
        <span className="truncate">The Harbour Ledger</span>
        <KitClose16 style={{ width: 11, height: 11 }} className="ml-1 shrink-0 text-[#9C8C74]" />
      </span>
      <span className="hidden h-[26px] min-w-0 max-w-[160px] items-center gap-2 rounded-t-[8px] px-2.5 text-[#9C8C74] @min-[520px]/win:flex">
        <span className="h-3.5 w-2.5 shrink-0 rounded-[1px] bg-[linear-gradient(160deg,#2E4A5E,#16232D)]" />
        <span className="truncate">Small Weather</span>
      </span>
      <KitAdd16 style={{ width: 14, height: 14 }} className="mb-1.5 ml-1 text-[#9C8C74]" />
    </span>
  );
}

export function NotionTitle() {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-1.5 pl-2.5 text-[12px] text-[#5F5E5B]">
      <KitArrowLeft16 className="shrink-0" />
      <KitArrowRight16 className="shrink-0 text-[#B4B4B0]" />
      <span className="ml-1 truncate">Thesis</span>
      <span className="text-[#B4B4B0]">/</span>
      <span className="truncate text-[#37352F]">Chapter 3: Methods</span>
      <span className="ml-auto hidden shrink-0 items-center gap-3 pr-2 @min-[520px]/win:flex">
        <span className="text-[#9B9A97]">Edited 4m ago</span>
        <span>Share</span>
        <KitComment16 />
        <KitStar16 />
        <KitMoreHorizontal16 />
      </span>
    </span>
  );
}

/* ====================================================================== */
/* Steam: library                                                          */
/* ====================================================================== */

const STEAM = {
  bg: "#1B1F26",
  panel: "#1F232B",
  nav: "#171A21",
  line: "rgb(255 255 255 / 0.07)",
  ink: "#DCDEDF",
  ink2: "#9AA3AD",
  ink3: "#6E7883",
  blue: "#1A9FFF",
};

/** Library games: fictional titles with little painted icons. */
const LIB: { n: string; c: [string, string]; note?: string }[] = [
  { n: "Ashgrove", c: ["#6FAF7B", "#13221A"] },
  { n: "Brightwater Co.", c: ["#5FA6D6", "#0F2333"] },
  { n: "Cinder & Salt", c: ["#E07A4B", "#2A120C"] },
  { n: "Dune Relay", c: ["#D9B36A", "#2A2010"], note: "Update queued" },
  { n: "Fieldnotes", c: ["#9BC28A", "#1B2617"] },
  { n: "Glasswing", c: ["#B49AE8", "#1E1630"] },
  { n: "Harbour Lights", c: ["#F2B45A", "#231708"] },
  { n: "Low Orbit Courier", c: ["#D9C26A", "#2A2414"] },
  { n: "Ninefold", c: ["#5A7FA8", "#141C28"] },
  { n: "Quiet Engine", c: ["#C27BA0", "#24121C"] },
  { n: "Saltline", c: ["#FF8A4C", "#0E2230"] },
  { n: "Tidewalker", c: ["#4FB3A6", "#0D2421"] },
  { n: "Underhill", c: ["#8A9A5B", "#1A1D10"] },
];

function GameIcon({ c, i }: { c: [string, string]; i: number }) {
  // A tiny emblem per game: different shapes so the list doesn't read as swatches.
  const shapes = [
    <circle key="a" cx="8" cy="9" r="4" fill={c[0]} />,
    <path key="b" d="M3 12 L8 3 L13 12Z" fill={c[0]} />,
    <rect key="c" x="4" y="4" width="8" height="8" rx="1" fill={c[0]} transform="rotate(45 8 8)" />,
    <path key="d" d="M2 11 Q8 2 14 11Z" fill={c[0]} />,
    <path key="e" d="M3 4h10v3H3zM3 9h7v3H3z" fill={c[0]} />,
  ];
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" className="shrink-0 rounded-[2px]" aria-hidden>
      <rect width="16" height="16" fill={c[1]} />
      {shapes[i % shapes.length]}
      <rect width="16" height="16" fill="url(#steam-sheen)" />
    </svg>
  );
}

/** A small painted avatar, like a profile picture. */
export const AVATAR_COVERS: Cover[] = [
  { style: "orb", colors: ["#16232D", "#57CBDE", "#E9F6F8"], seed: 41 },
  { style: "pines", colors: ["#E7B98A", "#2A3A2E", "#F4D9B8"], seed: 42 },
  { style: "swiss", colors: ["#F1ECE2", "#C4566B", "#2B3A5E"], seed: 43 },
  { style: "tide", colors: ["#3A1D4A", "#B49AE8", "#F2B45A"], seed: 44 },
  { style: "dunes", colors: ["#2C4357", "#7FA9D6", "#F1D9BC"], seed: 45 },
  { style: "bloom", colors: ["#1F3B2B", "#6FAF7B", "#D2EBC9"], seed: 46 },
];

/** A small painted avatar, like a profile picture. */
function Avatar({ i, size = 24, ring }: { i: number; size?: number; ring?: string }) {
  const c = AVATAR_COVERS[i % AVATAR_COVERS.length];
  return (
    <span className="relative inline-block shrink-0 overflow-hidden rounded-[2px]" style={{ width: size, height: size, boxShadow: ring ? `0 0 0 1.5px ${ring}` : undefined }}>
      <Art paint={paintCover(c)} seed={c.seed} />
    </span>
  );
}

export function SteamApp() {
  const [sel, setSel] = useState(10);
  const [open, setOpen] = useState(true);
  const g = LIB[sel];
  const isSaltline = g.n === "Saltline";
  return (
    <div className="@container/app flex h-full flex-col text-[12px]" style={{ background: STEAM.bg, color: STEAM.ink }}>
      <svg width="0" height="0" className="absolute" aria-hidden>
        <defs>
          <linearGradient id="steam-sheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FAFAF8" stopOpacity="0.18" />
            <stop offset="0.5" stopColor="#FAFAF8" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
      {/* Top nav */}
      <nav className="flex h-9 shrink-0 items-center gap-4 border-b px-3" style={{ background: STEAM.nav, borderColor: STEAM.line }}>
        <span className="flex gap-1.5" style={{ color: STEAM.ink3 }}>
          <KitArrowLeft16 style={{ width: 14, height: 14 }} />
          <KitArrowRight16 style={{ width: 14, height: 14 }} />
        </span>
        {["STORE", "LIBRARY", "COMMUNITY"].map((t) => (
          <span key={t} className="text-[12.5px] font-semibold tracking-[0.02em]" style={{ color: t === "LIBRARY" ? STEAM.blue : STEAM.ink2 }}>
            {t}
          </span>
        ))}
        <span className="hidden text-[12.5px] font-semibold tracking-[0.02em] @min-[560px]/app:inline" style={{ color: STEAM.ink2 }}>
          MIKA.WAV
        </span>
        <span className="ml-auto flex items-center gap-2 text-[11px]" style={{ color: STEAM.ink2 }}>
          <span className="hidden @min-[520px]/app:inline">$4.20</span>
          <Avatar i={0} size={20} ring="#57CBDE" />
          <span className="hidden @min-[460px]/app:inline">mika.wav</span>
        </span>
      </nav>

      <div className="flex min-h-0 flex-1">
        {/* Left: library list */}
        <aside className="relative hidden w-[188px] shrink-0 flex-col border-r @min-[480px]/app:flex" style={{ background: STEAM.panel, borderColor: STEAM.line }}>
          <div className="flex items-center gap-2 px-2.5 pb-1.5 pt-2" style={{ color: STEAM.ink2 }}>
            <KitHome16 style={{ width: 14, height: 14 }} />
            <span className="text-[12px] font-medium">Home</span>
            <KitGrid16 style={{ width: 16, height: 16 }} className="ml-auto" />
          </div>
          <div className="mx-2 flex h-6 items-center gap-1.5 rounded-[2px] bg-[#2A2F38] px-2 text-[11px]" style={{ color: STEAM.ink3 }}>
            <KitSearch16 style={{ width: 12, height: 12 }} />
            Search
            <KitFilter16 style={{ width: 12, height: 12 }} className="ml-auto" />
          </div>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="mt-2 flex items-center gap-1 px-2.5 py-1 text-left text-[11px] font-semibold uppercase tracking-[0.04em]"
            style={{ color: STEAM.ink2 }}
          >
            {open ? <KitChevronDown12 /> : <KitChevronRight12 />}
            All games <span style={{ color: STEAM.ink3 }}>(24)</span>
          </button>
          <div className="relative min-h-0 flex-1 overflow-hidden">
            {open &&
              LIB.map((x, i) => ({ x, i }))
                // The list is scrolled so the selected game is in view.
                .slice(Math.max(0, Math.min(sel - 6, LIB.length - 9)))
                .map(({ x, i }) => (
                <button
                  type="button"
                  key={x.n}
                  onClick={() => setSel(i)}
                  className="flex h-[22px] w-full items-center gap-2 px-3 text-left text-[12px]"
                  style={i === sel ? { background: "#3D4450", color: "#F2F3F4" } : { color: i === 3 ? STEAM.ink : STEAM.ink2 }}
                >
                  <GameIcon c={x.c} i={i} />
                  <span className="truncate">{x.n}</span>
                  {x.note && <KitDownload16 style={{ width: 12, height: 12, color: STEAM.blue }} className="ml-auto shrink-0" />}
                </button>
                ))}
            <Scrollbar top="44%" size="34%" />
          </div>
        </aside>

        {/* Main: the selected game */}
        <main className="relative min-w-0 flex-1 overflow-hidden">
          <div className="relative h-[38%] min-h-[88px] overflow-hidden">
            {isSaltline ? (
              <Art name="game-1" paint={paintBanner} seed={11} label="Saltline banner" />
            ) : (
              <Art paint={paintCover({ style: "pines", colors: [g.c[1], "#0A0D12", g.c[0]], seed: sel + 3 })} seed={sel + 3} />
            )}
            <span className="absolute bottom-3 left-4 font-display text-[clamp(18px,2.4cqw,30px)] font-semibold uppercase leading-none tracking-[0.22em] text-[#F3EEE4] [text-shadow:0_2px_12px_rgb(0_0_0/0.6)]">
              {g.n}
            </span>
          </div>
          {/* Play row */}
          <div className="flex items-center gap-4 border-b px-4 py-2.5" style={{ background: "#20252E", borderColor: STEAM.line }}>
            <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[2px] bg-[linear-gradient(90deg,#6EC23B,#3E9A2E)] px-4 text-[13px] font-semibold text-[#F4FBEF] shadow-[0_1px_0_rgb(255_255_255/0.2)_inset]">
              <KitPlaySolid16 /> PLAY
            </span>
            <Stat k="LAST PLAYED" v="Yesterday" />
            <Stat k="PLAY TIME" v="42.6 hours" className="hidden @min-[460px]/app:block" />
            <div className="hidden min-w-[110px] @min-[600px]/app:block">
              <div className="text-[10.5px] font-semibold tracking-[0.04em]" style={{ color: STEAM.ink3 }}>
                ACHIEVEMENTS
              </div>
              <div className="flex items-center gap-2 text-[12px]">
                <span>37/52</span>
                <span className="h-1.5 w-16 overflow-hidden rounded-[2px] bg-[#3A404B]">
                  <span className="block h-full w-[71%] bg-[linear-gradient(90deg,#1A9FFF,#57CBDE)]" />
                </span>
              </div>
            </div>
            <span className="ml-auto flex gap-2.5" style={{ color: STEAM.ink3 }}>
              <KitSettings16 />
              <KitInfo16 />
              <KitStar16 />
            </span>
          </div>
          {/* Friends who play, recent activity */}
          <div className="relative grid gap-3 p-3 @min-[560px]/app:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <section className="rounded-[2px] p-2.5" style={{ background: "#232832" }}>
              <h4 className="text-[11px] font-semibold tracking-[0.04em]" style={{ color: STEAM.ink2 }}>
                FRIENDS WHO PLAY
              </h4>
              <p className="mt-1 text-[11px]" style={{ color: STEAM.ink3 }}>
                3 friends playing now
              </p>
              <div className="mt-2 flex items-center gap-1.5">
                {[1, 2, 3].map((s) => (
                  <Avatar key={s} i={s} size={26} ring="#6EC23B" />
                ))}
                {[4, 5].map((s) => (
                  <Avatar key={s} i={s} size={26} />
                ))}
                <span className="ml-1 text-[11px]" style={{ color: STEAM.ink3 }}>
                  +6
                </span>
              </div>
            </section>
            <section className="hidden rounded-[2px] p-2.5 @min-[560px]/app:block" style={{ background: "#232832" }}>
              <h4 className="text-[11px] font-semibold tracking-[0.04em]" style={{ color: STEAM.ink2 }}>
                RECENT ACTIVITY
              </h4>
              <div className="mt-2 flex gap-2.5">
                <span className="h-[46px] w-[82px] shrink-0 overflow-hidden rounded-[2px]">
                  <Art paint={paintBanner} seed={23} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[10.5px] font-semibold" style={{ color: STEAM.blue }}>
                    PATCH NOTES · 28 NOV
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] font-medium">Update 1.4.2: Lighthouse Keepers</span>
                  <span className="block truncate text-[11px]" style={{ color: STEAM.ink3 }}>
                    New night routes, harbour fixes, 214 MB
                  </span>
                </span>
              </div>
            </section>
          </div>
          <Scrollbar top="4%" size="46%" />
        </main>
      </div>

      {/* Bottom bar */}
      <footer className="flex h-7 shrink-0 items-center gap-3 border-t px-3 text-[11px]" style={{ background: STEAM.nav, borderColor: STEAM.line, color: STEAM.ink2 }}>
        <span className="hidden items-center gap-1 whitespace-nowrap @min-[460px]/app:flex">
          <KitAdd12 /> Add a Game
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap @min-[460px]/app:mx-auto">
          <KitDownload16 style={{ width: 13, height: 13 }} />
          Downloads <span className="hidden @min-[560px]/app:inline" style={{ color: STEAM.ink3 }}>· 1 of 2 items complete</span>
        </span>
        <span className="ml-auto flex items-center gap-1.5 whitespace-nowrap">
          Friends &amp; Chat <KitChats16 style={{ width: 14, height: 14 }} />
        </span>
      </footer>
    </div>
  );
}

function Stat({ k, v, className = "" }: { k: string; v: string; className?: string }) {
  return (
    <div className={`shrink-0 ${className}`}>
      <div className="text-[10.5px] font-semibold tracking-[0.04em]" style={{ color: STEAM.ink3 }}>
        {k}
      </div>
      <div className="text-[12px]">{v}</div>
    </div>
  );
}

/* ====================================================================== */
/* OBS Studio                                                              */
/* ====================================================================== */

const OBS = { bg: "#1F1E23", dock: "#29282E", head: "#232227", line: "#38373E", ink: "#E4E3E8", ink2: "#A9A8B0", ink3: "#77767E", sel: "#3B5BDB" };

function Dock({ title, children, foot, className = "" }: { title: string; children: ReactNode; foot?: ReactNode; className?: string }) {
  return (
    <section className={`flex min-w-0 flex-col border ${className}`} style={{ background: OBS.dock, borderColor: OBS.line }}>
      <h4 className="flex h-5 shrink-0 items-center px-2 text-[11px]" style={{ background: OBS.head, color: OBS.ink2 }}>
        {title}
      </h4>
      <div className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
      {foot && (
        <div className="flex h-5 shrink-0 items-center gap-2 border-t px-1.5" style={{ borderColor: OBS.line, color: OBS.ink2 }}>
          {foot}
        </div>
      )}
    </section>
  );
}

const DockTools = () => (
  <>
    <KitAdd12 />
    <span className="text-[13px] leading-none">−</span>
    <KitSettings16 style={{ width: 12, height: 12 }} />
    <span className="ml-auto flex gap-1.5">
      <KitArrowUp12 />
      <KitArrowDown12 />
    </span>
  </>
);

/** A level meter with a dB scale, moving with the tick. */
function Meter({ level, tick, seed }: { level: number; tick: number; seed: number }) {
  const v = Math.max(0.05, Math.min(0.98, level + Math.sin(tick * 1.7 + seed) * 0.08 + Math.sin(tick * 3.1 + seed * 2) * 0.05));
  return (
    <div>
      <div className="relative h-[5px] overflow-hidden bg-[#141317]">
        <span className="absolute inset-y-0 left-0 bg-[linear-gradient(90deg,#3CBF5A_0%,#3CBF5A_68%,#E2C341_68%,#E2C341_86%,#E0504A_86%)] transition-[width] duration-200" style={{ width: `${v * 100}%`, backgroundSize: "var(--meter-w, 100%) 100%" }} />
      </div>
      <div className="mt-[1px] flex justify-between text-[8.5px] leading-none tabular-nums" style={{ color: OBS.ink3 }}>
        {["-60", "-45", "-30", "-20", "-10", "-5", "0"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
    </div>
  );
}

export function ObsApp() {
  const tick = useTick();
  const s = stream(tick);
  const [scene, setScene] = useState(1);
  const scenes = ["Starting Soon", "Gameplay", "Just Chatting", "BRB"];
  const sources: { n: string; icon: ReactNode; on: boolean; lock: boolean }[] = [
    { n: "Webcam", icon: <KitVideo16 />, on: true, lock: true },
    { n: "Alerts", icon: <KitMonitor16 />, on: true, lock: false },
    { n: "Lower third", icon: <KitText16 />, on: false, lock: false },
    { n: "Saltline (Game)", icon: <KitGamepad16 />, on: true, lock: true },
    { n: "Frame overlay", icon: <KitImage16 />, on: true, lock: true },
  ];
  const live = s.live;
  return (
    <div className="@container/app flex h-full flex-col text-[11px]" style={{ background: OBS.bg, color: OBS.ink }}>
      {/* Menu bar */}
      <div className="flex h-[22px] shrink-0 items-center gap-3 px-2 text-[11.5px]" style={{ color: OBS.ink }}>
        {["File", "Edit", "View", "Docks", "Profile", "Scene Collection", "Tools", "Help"].map((m, i) => (
          <span key={m} className={i > 4 ? "hidden @min-[520px]/app:inline" : ""}>
            {m}
          </span>
        ))}
      </div>
      {/* Preview: the canvas, letterboxed in the dark preview area */}
      <div className="flex min-h-0 flex-1 items-center justify-center px-2 pb-1.5" style={{ background: "#141317" }}>
        <div className="relative aspect-video max-h-full w-auto max-w-full" style={{ height: "100%" }}>
          <div className="absolute inset-0 overflow-hidden">
            <Art name="stream-frame" paint={paintGameFrame} seed={5} label="Game capture" />
            {/* Webcam source, selected: red outline with handles, as in OBS */}
            <div className="absolute bottom-[5%] right-[3%] aspect-[4/3] w-[24%] outline outline-1 outline-[#E0504A]">
              <Art name="webcam" paint={paintWebcam} seed={9} label="Webcam" />
              {["-left-[2px] -top-[2px]", "-right-[2px] -top-[2px]", "-left-[2px] -bottom-[2px]", "-right-[2px] -bottom-[2px]"].map((p) => (
                <span key={p} className={`absolute h-[4px] w-[4px] bg-[#E0504A] ${p}`} />
              ))}
            </div>
          </div>
        </div>
      </div>
      {/* Docks */}
      <div className="grid h-[118px] shrink-0 grid-cols-[1fr_1.15fr_1.5fr] grid-rows-[minmax(0,1fr)] gap-[3px] px-[3px] @min-[640px]/app:grid-cols-[1fr_1.2fr_1.6fr_0.95fr_1.05fr]">
        <Dock title="Scenes" foot={<DockTools />}>
          {scenes.map((n, i) => (
            <button
              type="button"
              key={n}
              onClick={() => setScene(i)}
              className="block h-[18px] w-full truncate px-2 text-left text-[11px]"
              style={i === scene ? { background: OBS.sel, color: "#F3F4FB" } : { color: OBS.ink }}
            >
              {n}
            </button>
          ))}
        </Dock>
        <Dock title="Sources" foot={<DockTools />}>
          {sources.map((x, i) => (
            <div key={x.n} className="flex h-[18px] items-center gap-1.5 px-2" style={i === 0 ? { background: "#34333B" } : undefined}>
              <span className="shrink-0 [&>svg]:h-3 [&>svg]:w-3" style={{ color: OBS.ink2 }}>
                {x.icon}
              </span>
              <span className="min-w-0 flex-1 truncate" style={{ color: x.on ? OBS.ink : OBS.ink3 }}>
                {x.n}
              </span>
              <KitEye16 style={{ width: 12, height: 12, color: x.on ? OBS.ink2 : OBS.ink3, opacity: x.on ? 1 : 0.5 }} />
              {x.lock ? <KitLock12 style={{ color: OBS.ink2 }} /> : <KitLockOpen12 style={{ color: OBS.ink3 }} />}
            </div>
          ))}
        </Dock>
        <Dock title="Audio Mixer">
          <div className="space-y-1 px-2 pt-1">
            {[
              { n: "Mic/Aux", db: "-12.4 dB", level: 0.62, vol: 0.78, icon: <KitMicrophone16 style={{ width: 12, height: 12 }} /> },
              { n: "Desktop Audio", db: "-18.0 dB", level: 0.45, vol: 0.6, icon: <KitVolumeHigh16 style={{ width: 12, height: 12 }} /> },
            ].map((c, i) => (
              <div key={c.n}>
                <div className="flex items-center justify-between text-[11px]">
                  <span>{c.n}</span>
                  <span className="tabular-nums" style={{ color: OBS.ink2 }}>
                    {c.db}
                  </span>
                </div>
                <Meter level={c.level} tick={tick} seed={i * 3 + 1} />
                <div className="mt-0.5 flex items-center gap-1.5" style={{ color: OBS.ink2 }}>
                  <span className="relative h-[3px] flex-1 rounded-[2px] bg-[#45444C]">
                    <span className="absolute inset-y-0 left-0 rounded-[2px] bg-[#6C8BF5]" style={{ width: `${c.vol * 100}%` }} />
                    <span className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#D8D7DE]" style={{ left: `${c.vol * 100}%` }} />
                  </span>
                  {c.icon}
                  <KitSettings16 style={{ width: 12, height: 12 }} />
                </div>
              </div>
            ))}
          </div>
        </Dock>
        <Dock title="Scene Transitions" className="hidden @min-[640px]/app:flex">
          <div className="space-y-1.5 p-2">
            <div className="flex h-[20px] items-center justify-between border px-1.5" style={{ borderColor: OBS.line, background: "#212026" }}>
              Fade <KitChevronDown12 style={{ color: OBS.ink2 }} />
            </div>
            <div className="flex items-center justify-between">
              <span style={{ color: OBS.ink2 }}>Duration</span>
              <span className="border px-1.5 tabular-nums" style={{ borderColor: OBS.line, background: "#212026" }}>
                300 ms
              </span>
            </div>
          </div>
        </Dock>
        <Dock title="Controls" className="hidden @min-[640px]/app:flex">
          <div className="space-y-[3px] p-1">
            {["Stop Streaming", "Start Recording", "Studio Mode", "Settings", "Exit"].map((b, i) => (
              <div
                key={b}
                className="flex h-4 items-center justify-center rounded-[2px] text-[10.5px]"
                style={i === 0 ? { background: "#5A3236", color: "#F4E6E6" } : { background: "#3A3941", color: OBS.ink }}
              >
                {b}
              </div>
            ))}
          </div>
        </Dock>
      </div>
      {/* Status bar */}
      <footer className="flex h-[22px] shrink-0 items-center justify-end gap-3 px-2.5 text-[11px] tabular-nums" style={{ color: OBS.ink2 }}>
        <span className="flex items-center gap-1" style={{ color: OBS.ink }}>
          <span className="live-dot h-[7px] w-[7px] rounded-full bg-[#E0504A]" /> LIVE: {hms(live)}
        </span>
        <span>REC: off</span>
        <span className="hidden @min-[460px]/app:inline">CPU: 4.1%</span>
        <span className="hidden @min-[520px]/app:inline">60.00 / 60.00 FPS</span>
        <span>6000 kb/s</span>
      </footer>
    </div>
  );
}

/** Spotify style: 3:51, no leading zero on minutes. */
function mss(sec: number) {
  const t = Math.max(0, Math.floor(sec));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

function hms(sec: number) {
  const h = Math.floor(sec / 3600);
  return `${String(h).padStart(2, "0")}:${fmt(sec % 3600)}`;
}

/* ====================================================================== */
/* Spotify                                                                 */
/* ====================================================================== */

const SP = { bg: "#000000", panel: "#121212", row: "#1F1F1F", ink: "#F4F4F2", ink2: "#B3B3B3", ink3: "#7A7A7A", green: "#1ED760" };

const COVERS: Record<string, Cover> = {
  slow: { style: "dunes", colors: ["#E9C7A3", "#C4566B", "#F3E3CC"], seed: 4, label: "Slow Sundays" },
  liked: { style: "bloom", colors: ["#4B3FCB", "#8E7BEA", "#C9C2F7"], seed: 8 },
  rain: { style: "pines", colors: ["#2B3A5E", "#0D1220", "#E3A256"], seed: 12 },
  kilns: { style: "orb", colors: ["#1A0E10", "#FF6A3D", "#FFD3A6"], seed: 16 },
  bus: { style: "swiss", colors: ["#F1ECE2", "#0E3B33", "#C6F24E"], seed: 20 },
  tide: { style: "tide", colors: ["#9CC9B8", "#3E7D6E", "#F1C79E"], seed: 24 },
  focus: { style: "swiss", colors: ["#1B1F1D", "#E9C7A3", "#5FC9B5"], seed: 28 },
};

const LIBRARY: { k: keyof typeof COVERS; n: string; sub: string }[] = [
  { k: "liked", n: "Liked Songs", sub: "Playlist · 412 songs" },
  { k: "slow", n: "Slow Sundays", sub: "Playlist · Ines" },
  { k: "rain", n: "Rain on Tin", sub: "Album · Small Hours" },
  { k: "kilns", n: "Afterburn", sub: "Single · Kilns" },
  { k: "bus", n: "Night Bus Club", sub: "Artist" },
  { k: "tide", n: "Low Tide Study", sub: "Album · Mara Ilse" },
  { k: "focus", n: "Deep Work, Vol. 2", sub: "Playlist · Ines" },
];

/** The playlist: the five queue tracks plus a few more. Album covers per track. */
const PLAYLIST: { t: string; a: string; al: string; len: number; cover: keyof typeof COVERS; q?: number }[] = [
  { t: "Paper Lanterns", a: "Soft Harbor", al: "Lanterns", len: 231, cover: "slow", q: 3 },
  { t: "Low Tide Study", a: "Mara Ilse", al: "Low Tide Study", len: 214, cover: "tide", q: 0 },
  { t: "Rain on Tin", a: "Small Hours", al: "Rain on Tin", len: 305, cover: "rain", q: 4 },
  { t: "Overpass", a: "Night Bus Club", al: "Last Stop", len: 242, cover: "bus", q: 2 },
  { t: "Afterburn", a: "Kilns", al: "Afterburn", len: 187, cover: "kilns", q: 1 },
  { t: "Harbour at Six", a: "Soft Harbor", al: "Lanterns", len: 198, cover: "slow" },
  { t: "Copper Kettle", a: "Mara Ilse", al: "Low Tide Study", len: 176, cover: "tide" },
  { t: "Long Way Round", a: "Small Hours", al: "Rain on Tin", len: 263, cover: "rain" },
];

function CoverImg({ k, size, playing }: { k: keyof typeof COVERS; size: number | string; playing?: boolean }) {
  const name = playing ? "album-1" : undefined;
  return (
    <span className="block shrink-0 overflow-hidden rounded-[4px]" style={{ width: size, height: size }}>
      <Art name={name} paint={paintCover(COVERS[k])} seed={COVERS[k].seed} />
    </span>
  );
}

export function SpotifyApp() {
  const m = useMusic();
  const playingRow = PLAYLIST.findIndex((p) => p.q === m.index);
  const now = PLAYLIST[playingRow] ?? PLAYLIST[0];
  const t = QUEUE[m.index];
  return (
    <div className="@container/app flex h-full flex-col text-[12px]" style={{ background: SP.bg, color: SP.ink }}>
      <div className="flex min-h-0 flex-1 gap-2 px-2">
        {/* Your Library */}
        <aside className="relative hidden w-[200px] shrink-0 flex-col overflow-hidden rounded-[8px] @min-[520px]/app:flex" style={{ background: SP.panel }}>
          <div className="flex items-center gap-2 px-3 pb-2 pt-3 font-semibold" style={{ color: SP.ink }}>
            Your Library <KitAdd16 className="ml-auto" style={{ color: SP.ink2 }} />
          </div>
          <div className="flex gap-1.5 px-3 text-[11px]">
            {["Playlists", "Albums", "Artists"].map((c, i) => (
              <span key={c} className="rounded-[8px] px-2 py-0.5" style={{ background: i === 0 ? SP.ink : "#2A2A2A", color: i === 0 ? "#121212" : SP.ink }}>
                {c}
              </span>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between px-3 text-[11px]" style={{ color: SP.ink2 }}>
            <KitSearch16 style={{ width: 13, height: 13 }} />
            <span className="flex items-center gap-1">
              Recents <KitList16 style={{ width: 16, height: 16 }} />
            </span>
          </div>
          <div className="relative mt-1 min-h-0 flex-1 overflow-hidden px-1">
            {LIBRARY.map((x) => (
              <div key={x.n} className="flex items-center gap-2.5 rounded-[4px] px-2 py-1" style={x.k === "slow" ? { background: SP.row } : undefined}>
                <CoverImg k={x.k} size={32} />
                <span className="min-w-0">
                  <span className="block truncate text-[12px]" style={{ color: x.k === "slow" ? SP.green : SP.ink }}>
                    {x.n}
                  </span>
                  <span className="block truncate text-[11px]" style={{ color: SP.ink2 }}>
                    {x.sub}
                  </span>
                </span>
              </div>
            ))}
            <Scrollbar top="10%" size="45%" />
          </div>
        </aside>

        {/* Playlist */}
        <main className="relative min-w-0 flex-1 overflow-hidden rounded-[8px]" style={{ background: `linear-gradient(180deg, #6E3B3F 0, #3A2224 110px, ${SP.panel} 210px)` }}>
          <div className="flex items-end gap-3 px-4 pb-2.5 pt-3">
            <span className="shadow-[0_8px_24px_rgb(0_0_0/0.45)]">
              <CoverImg k="slow" size={64} />
            </span>
            <span className="min-w-0 pb-0.5">
              <span className="block text-[11px]">Playlist</span>
              <span className="mt-0.5 block truncate text-[20px] font-bold leading-[24px] tracking-[-0.01em]">Slow Sundays</span>
              <span className="mt-1 block truncate text-[11px]" style={{ color: "#D9CFCF" }}>
                <b className="font-semibold text-[#F4F4F2]">Ines</b> · 34 songs, 2 hr 11 min
              </span>
            </span>
          </div>
          <div className="flex items-center gap-4 px-4 pb-1.5">
            <button type="button" onClick={music.toggle} aria-label={m.playing ? "Pause" : "Play"} className="grid h-8 w-8 place-items-center rounded-full text-[#0B0B0B]" style={{ background: SP.green }}>
              {m.playing ? <KitPauseSolid16 /> : <KitPlaySolid16 />}
            </button>
            <KitShuffle16 style={{ color: SP.ink2 }} />
            <KitDownload16 style={{ color: SP.ink2 }} />
            <KitMoreHorizontal16 style={{ color: SP.ink2 }} />
            <span className="ml-auto flex items-center gap-1 text-[11px]" style={{ color: SP.ink2 }}>
              List <KitList16 style={{ width: 16, height: 16 }} />
            </span>
          </div>
          {/* Track table */}
          <div className="grid grid-cols-[22px_minmax(0,1fr)_40px] items-center gap-3 border-b px-4 pb-1.5 text-[11px] @min-[560px]/app:grid-cols-[22px_minmax(0,1.4fr)_minmax(0,1fr)_40px]" style={{ borderColor: "rgb(255 255 255 / 0.1)", color: SP.ink2 }}>
            <span className="text-right">#</span>
            <span>Title</span>
            <span className="hidden @min-[560px]/app:block">Album</span>
            <KitClock16 style={{ width: 13, height: 13 }} className="justify-self-end" />
          </div>
          <div className="relative px-2 pt-1">
            {PLAYLIST.map((p, i) => {
              const on = i === playingRow;
              return (
                <button
                  type="button"
                  key={p.t}
                  onClick={() => p.q !== undefined && music.select(p.q)}
                  className="grid w-full grid-cols-[22px_minmax(0,1fr)_40px] items-center gap-3 rounded-[4px] px-2 py-[3px] text-left @min-[560px]/app:grid-cols-[22px_minmax(0,1.4fr)_minmax(0,1fr)_40px]"
                  style={on ? { background: "rgb(255 255 255 / 0.1)" } : undefined}
                >
                  <span className="text-right tabular-nums" style={{ color: on ? SP.green : SP.ink2 }}>
                    {on && m.playing ? <Bars /> : i + 1}
                  </span>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <CoverImg k={p.cover} size={28} playing={on} />
                    <span className="min-w-0">
                      <span className="block truncate text-[12px]" style={{ color: on ? SP.green : SP.ink }}>
                        {p.t}
                      </span>
                      <span className="block truncate text-[11px]" style={{ color: SP.ink2 }}>
                        {p.a}
                      </span>
                    </span>
                  </span>
                  <span className="hidden truncate text-[11.5px] @min-[560px]/app:block" style={{ color: SP.ink2 }}>
                    {p.al}
                  </span>
                  <span className="justify-self-end text-[11.5px] tabular-nums" style={{ color: SP.ink2 }}>
                    {mss(p.len)}
                  </span>
                </button>
              );
            })}
          </div>
          <Scrollbar top="12%" size="38%" />
        </main>
      </div>

      {/* Player bar */}
      <footer className="grid h-[64px] shrink-0 grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] items-center gap-3 px-3 @min-[560px]/app:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)]">
        <span className="flex min-w-0 items-center gap-2.5">
          <CoverImg k={now.cover} size={44} playing />
          <span className="min-w-0">
            <span className="block truncate text-[12px]">{t.title}</span>
            <span className="block truncate text-[11px]" style={{ color: SP.ink2 }}>
              {t.artist}
            </span>
          </span>
          <KitCheckCircle16 className="shrink-0" style={{ color: SP.green }} />
        </span>
        <span className="flex min-w-0 flex-col items-center gap-1">
          <span className="flex items-center gap-4" style={{ color: SP.ink2 }}>
            <KitShuffle16 style={{ color: SP.green }} />
            <button type="button" aria-label="Previous track" onClick={() => music.skip(-1)}>
              <KitPreviousSolid16 />
            </button>
            <button type="button" aria-label={m.playing ? "Pause" : "Play"} onClick={music.toggle} className="grid h-7 w-7 place-items-center rounded-full text-[#0B0B0B]" style={{ background: SP.ink }}>
              {m.playing ? <KitPauseSolid16 /> : <KitPlaySolid16 />}
            </button>
            <button type="button" aria-label="Next track" onClick={() => music.skip(1)}>
              <KitNextSolid16 />
            </button>
            <KitRepeat16 />
          </span>
          <span className="flex w-full items-center gap-2 text-[10.5px] tabular-nums" style={{ color: SP.ink2 }}>
            <span>{mss(m.pos)}</span>
            <span className="h-[3px] flex-1 overflow-hidden rounded-[2px] bg-[#4D4D4D]">
              <span className="block h-full origin-left rounded-[2px] bg-[#F4F4F2] transition-transform duration-1000 ease-linear" style={{ transform: `scaleX(${m.progress})` }} />
            </span>
            <span>{mss(t.length)}</span>
          </span>
        </span>
        <span className="hidden items-center justify-end gap-2.5 @min-[560px]/app:flex" style={{ color: SP.ink2 }}>
          <KitHeartSolid16 style={{ width: 14, height: 14, color: SP.green }} />
          <KitList16 style={{ width: 14, height: 14 }} />
          {m.playing ? <KitVolumeHigh16 style={{ width: 14, height: 14 }} /> : <KitVolumeOff16 style={{ width: 14, height: 14 }} />}
          <span className="h-[3px] w-[72px] overflow-hidden rounded-[2px] bg-[#4D4D4D]">
            <span className="block h-full w-[64%] rounded-[2px] bg-[#F4F4F2]" />
          </span>
        </span>
      </footer>
    </div>
  );
}

/** The little equaliser Spotify shows on the playing row. */
function Bars() {
  return (
    <span className="wave inline-flex h-3 items-end gap-[2px]" aria-label="Playing">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className="wave-bar block w-[2px] origin-bottom bg-[#1ED760]" style={{ height: "100%", animationDelay: `${i * -0.23}s` }} />
      ))}
    </span>
  );
}

/* ====================================================================== */
/* Folio: an e-reader, sepia at night                                      */
/* ====================================================================== */

const FO = { bg: "#1C1611", page: "#221B15", side: "#1A140F", line: "rgb(233 220 194 / 0.09)", ink: "#E6D7BC", ink2: "#B9A98E", ink3: "#857660", amber: "#F2B45A" };

const TOC: [string, string, number][] = [
  ["1", "Ferry Weather", 1],
  ["2", "Inventory", 19],
  ["3", "The Customs House", 41],
  ["4", "Brine", 63],
  ["5", "A Ledger of Small Things", 88],
  ["6", "Lamplighters", 112],
  ["7", "The Harbour Ledger", 131],
  ["8", "Low Water", 159],
  ["9", "What the Gulls Knew", 184],
  ["10", "Ballast", 207],
];

const PAGE_L = [
  "kept its own slow arithmetic: ropes paid out, lamps lit in the order they had always been lit, a dog barking twice at the end of the mole and then thinking better of it. Ines had learned to read the quay the way her aunt read weather, by what was missing rather than what was there.",
  "Tonight nothing was missing. The Marisol had come in on the tide with her hold full and her crew quiet, which meant the crossing had been rough and nobody wanted to talk about it. The customs officer had signed without looking up. Even the gulls, who usually argued over the fish crates until midnight, had settled on the warehouse roof in a long grey line.",
];
const PAGE_R = [
  "She turned the ledger toward the lamp. Forty-one crates of salt cod, eleven of oranges, two of something marked only fragile in a hand she didn't know. She ran her finger down the column twice and the numbers held.",
  "Her aunt used to say a ledger was a promise you made to the morning. Ines had thought it a pretty way of saying paperwork, until the winter the numbers didn't hold and the morning came anyway.",
  "That winter had taught her the rest of it. You wrote down what came in and what went out, and in between you wrote down the weather, because the weather was the only clerk nobody could bribe. A late boat was a fact. A late boat on a calm night was a question.",
  "She closed the book, then opened it again and added the time, the tide and the wind, the way her aunt had, in the narrow column nobody else ever read.",
];

export function FolioApp() {
  return (
    <div className="@container/app flex h-full flex-col text-[12px]" style={{ background: FO.bg, color: FO.ink }}>
      {/* Command bar */}
      <div className="flex h-8 shrink-0 items-center gap-3 border-b px-3" style={{ borderColor: FO.line, color: FO.ink2 }}>
        <KitLocationArrow16 />
        <span className="text-[12px]">Contents</span>
        <span className="ml-auto flex items-center gap-3">
          <KitSearch16 />
          <KitBookmark16 />
          <KitShare16 className="hidden @min-[480px]/app:block" />
          <KitMoreHorizontal16 />
        </span>
      </div>
      <div className="flex min-h-0 flex-1">
        {/* Table of contents */}
        <aside className="relative hidden w-[184px] shrink-0 flex-col overflow-hidden border-r py-2 @min-[560px]/app:flex" style={{ background: FO.side, borderColor: FO.line }}>
          <div className="px-3 pb-2">
            <div className="text-[12px] font-semibold" style={{ color: FO.ink }}>
              The Harbour Ledger
            </div>
            <div className="text-[11px]" style={{ color: FO.ink3 }}>
              Ada Morrow
            </div>
          </div>
          {TOC.map(([n, t, p]) => {
            const on = n === "7";
            return (
              <div key={n} className="flex items-baseline gap-2 px-3 py-[3px] text-[11.5px]" style={on ? { background: "rgb(242 180 90 / 0.12)", color: FO.amber } : { color: FO.ink2 }}>
                <span className="w-3.5 shrink-0 text-right tabular-nums" style={{ color: on ? FO.amber : FO.ink3 }}>
                  {n}
                </span>
                <span className="min-w-0 flex-1 truncate">{t}</span>
                <span className="tabular-nums" style={{ color: on ? FO.amber : FO.ink3 }}>
                  {p}
                </span>
              </div>
            );
          })}
          <Scrollbar top="6%" size="58%" />
        </aside>
        {/* Page spread */}
        <main className="relative min-w-0 flex-1 overflow-hidden px-6 pt-3" style={{ background: FO.page }}>
          <div className="flex justify-between text-[9.5px] uppercase tracking-[0.16em]" style={{ color: FO.ink3 }}>
            <span>The Harbour Ledger</span>
            <span className="hidden @min-[620px]/app:inline">Chapter 7</span>
          </div>
          {/* Paginated: fixed-height columns fill top to bottom, and the overflow goes to
              hidden columns, so each page ends on a whole line. */}
          <div
            className="absolute inset-x-6 bottom-[30px] top-[34px] overflow-hidden font-serif text-[12.5px] leading-[19px] [column-count:1] [column-fill:auto] [column-gap:6%] [hyphens:auto] @min-[620px]/app:[column-count:2]"
            lang="en"
            style={{ color: FO.ink, textAlign: "justify" }}
          >
            {PAGE_L.map((p, i) => (
              <p key={i} className={i ? "indent-[1.4em]" : ""}>
                {p}
              </p>
            ))}
            <p className="my-2 text-center tracking-[0.5em]" style={{ color: FO.ink3 }}>
              ⁂
            </p>
            <p>
              <span className="float-left mr-1.5 mt-[3px] font-serif text-[40px] leading-[32px]" style={{ color: FO.amber }}>
                S
              </span>
              {PAGE_R[0].slice(1)}
            </p>
            {PAGE_R.slice(1).map((p, i) => (
              <p key={i} className="indent-[1.4em]">
                {p}
              </p>
            ))}
          </div>
          <div className="absolute inset-x-6 bottom-2 flex justify-between text-[10.5px] tabular-nums" style={{ color: FO.ink3 }}>
            <span>142</span>
            <span className="hidden @min-[620px]/app:inline">143</span>
          </div>
        </main>
      </div>
      {/* Bottom bar */}
      <footer className="flex h-8 shrink-0 items-center gap-3 border-t px-3 text-[11px] tabular-nums" style={{ borderColor: FO.line, color: FO.ink2 }}>
        <span>p. 142 of 318</span>
        <span className="relative h-[3px] flex-1 rounded-[2px]" style={{ background: "rgb(233 220 194 / 0.14)" }}>
          <span className="absolute inset-y-0 left-0 rounded-[2px]" style={{ width: "44.6%", background: FO.amber }} />
          <span className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: "44.6%", background: FO.amber }} />
        </span>
        <span className="hidden @min-[460px]/app:inline">12 min left in chapter</span>
        <span className="flex items-center gap-2.5 pl-1">
          <KitFont16 />
          <KitMoon16 style={{ color: FO.amber }} />
        </span>
      </footer>
    </div>
  );
}

/* ====================================================================== */
/* Notion                                                                  */
/* ====================================================================== */

const NO = { bg: "#FBFBFA", side: "#F7F7F5", ink: "#37352F", ink2: "#5F5E5B", ink3: "#9B9A97", line: "#EDEDEB", hover: "#EFEFED" };

export function NotionApp() {
  const [done, setDone] = useState([true, true, false, false]);
  const items = ["Outline the argument for 3.2", "Pull quotes from the interviews", "Draft section 3.2, about 1,200 words", "Send to Dr. Okafor by Friday"];
  const pageTree: [string, number, boolean?][] = [
    ["Thesis", 0],
    ["Chapter 1: Introduction", 1],
    ["Chapter 2: Literature", 1],
    ["Chapter 3: Methods", 1, true],
    ["Sources", 1],
    ["Reading list", 0],
    ["Weekly reviews", 0],
  ];
  return (
    <div className="@container/app flex h-full text-[12.5px]" style={{ background: NO.bg, color: NO.ink }}>
      <aside className="relative hidden w-[200px] shrink-0 flex-col border-r @min-[560px]/app:flex" style={{ background: NO.side, borderColor: NO.line }}>
        <div className="flex items-center gap-2 px-3 py-2.5">
          <span className="grid h-5 w-5 place-items-center rounded-[4px] bg-[#1F7A6B] text-[11px] font-semibold text-[#F4F1EA]">I</span>
          <span className="truncate text-[12.5px] font-medium">Ines&rsquo;s Notion</span>
          <KitChevronDown12 style={{ color: NO.ink3 }} />
        </div>
        {[
          [<KitSearch16 key="s" />, "Search"],
          [<KitHome16 key="h" />, "Home"],
          [<KitChats16 key="i" />, "Inbox"],
        ].map(([icon, label]) => (
          <div key={label as string} className="flex items-center gap-2 px-3 py-[3px]" style={{ color: NO.ink2 }}>
            <span className="[&>svg]:h-3.5 [&>svg]:w-3.5">{icon}</span>
            {label}
          </div>
        ))}
        <div className="mt-3 px-3 pb-1 text-[11px] font-medium" style={{ color: NO.ink3 }}>
          Private
        </div>
        {pageTree.map(([n, depth, on]) => (
          <div key={n} className="flex items-center gap-1.5 py-[3px] pr-2" style={{ paddingLeft: 12 + depth * 14, background: on ? NO.hover : undefined, color: on ? NO.ink : NO.ink2 }}>
            <KitChevronRight12 style={{ color: NO.ink3 }} />
            <span className="truncate">{n}</span>
          </div>
        ))}
        <div className="mt-auto flex items-center gap-2 border-t px-3 py-2 text-[11.5px]" style={{ borderColor: NO.line, color: NO.ink3 }}>
          <KitAdd16 style={{ width: 13, height: 13 }} /> New page
        </div>
      </aside>
      <main className="relative min-w-0 flex-1 overflow-hidden">
        <div className="h-[72px] overflow-hidden">
          <Art paint={paintCover({ style: "dunes", colors: ["#DCE7E1", "#8FB8A8", "#F0D9BC"], seed: 31 })} seed={31} />
        </div>
        <div className="mx-auto max-w-[520px] px-6 pb-4 @min-[640px]/app:px-10">
          <div className="-mt-4 grid h-8 w-8 place-items-center rounded-[4px] bg-[#FBFBFA] text-[18px] shadow-[0_0_0_1px_rgb(55_53_47/0.08)]">
            <span className="font-display text-[15px] font-semibold text-[#1F7A6B]">3</span>
          </div>
          <h3 className="mt-2 text-[20px] font-bold leading-[26px] tracking-[-0.01em]">Chapter 3: Methods</h3>
          <div className="mt-2 grid grid-cols-[88px_1fr] gap-y-1 text-[12px]">
            <span style={{ color: NO.ink3 }}>Status</span>
            <span>
              <span className="rounded-[3px] bg-[#FADEC9] px-1.5 py-px text-[11.5px] text-[#8A4B1E]">Drafting</span>
            </span>
            <span style={{ color: NO.ink3 }}>Due</span>
            <span>Friday, 4 December</span>
          </div>
          <div className="my-2.5 h-px" style={{ background: NO.line }} />
          <div className="flex gap-2 rounded-[4px] px-2.5 py-2 text-[12px]" style={{ background: "#F1F1EF" }}>
            <span>💡</span>
            <span>Keep 3.2 under 1,500 words. Methods should read as a recipe someone else could follow.</span>
          </div>
          <h4 className="mt-3 text-[14px] font-semibold">3.2 Data collection</h4>
          <ul className="mt-1.5 space-y-[3px]">
            {items.map((t, i) => (
              <li key={t}>
                <button type="button" onClick={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))} className="flex w-full items-center gap-2 text-left">
                  <span className={`grid h-3.5 w-3.5 shrink-0 place-items-center rounded-[3px] border ${done[i] ? "border-[#2383E2] bg-[#2383E2] text-[#F4F8FD]" : "border-[#B4B4B0]"}`}>
                    {done[i] && (
                      <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden>
                        <path d="M2 5.2l2 2L8 3" fill="none" stroke="currentColor" strokeWidth="1.6" />
                      </svg>
                    )}
                  </span>
                  <span className={done[i] ? "text-[#9B9A97] line-through decoration-[#C7C6C3]" : ""}>{t}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2.5 leading-[20px]" style={{ color: NO.ink }}>
            Interviews ran from 12 to 30 October, 14 participants, 38 to 61 minutes each. Transcripts are in <span className="underline decoration-[#C7C6C3] underline-offset-2">Sources / Interviews</span>.
          </p>
        </div>
        <Scrollbar top="6%" size="52%" tone="light" />
      </main>
    </div>
  );
}

export type { CSSProperties };
