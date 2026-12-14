"use client";

import { BrightnessHigh16Regular, Dismiss12Regular, DocumentText16Regular, Globe16Regular, Search16Regular } from "@fluentui/react-icons";
import { memo, type ComponentType, type CSSProperties, type ReactNode } from "react";
import { StartGlyph } from "@/components/icons";
import { IslandShell } from "@/components/kit/IslandShell";
import type { CCState } from "@/components/sections/control/model";
import { SysGlyph, type SysName } from "@/components/SysGlyph";
import { MomentApp, MomentCharging, MomentDnd, MomentMusic, MomentTimer } from "@/components/sections/teaser/island";
import { darkMark, toneClass, toneOf, type Tone } from "@/components/sections/teaser/tone";
import { SCENES, SCENE_BY_ID, wallpaperCss } from "@/lib/scenes";

/**
 * The eight small pictures in "More than a taskbar" (Figma 478:30104). Round 25c
 * (owner: no scaled-down screens in thumbnails): Search, Control Center, Window
 * previews and Every screen are simplified drawings at their real size (s = 1),
 * every label 11 px or more; the Scenes keys, the Island, the tray and the toasts
 * keep the real pieces (the keys and the toasts at the frame's scale). Every piece sits on a
 * 260 x 200 stage, centred in the card's picture well (the frame's well is
 * 260 wide at 1440); a wider well shows more wallpaper around it.
 *
 * Round 25: seven of them play a short loop of real states (loop.ts runs the
 * clock, cards.css the motion; transform and opacity only). Each loop's steps
 * and durations sit beside its picture. A picture with no step yet shows its
 * rest state (step 0); under reduced motion each shows its `still` step.
 *
 * Pictures only: the card's heading and line say what each shows, so the
 * wells are hidden from screen readers and nothing in them takes focus.
 */

export const LAKE = "/sections/more-than-taskbar/lake.webp";

/** A card's loop: each step's duration (ms), and the step shown under reduced motion. */
export type Loop = { durs: readonly number[]; still: string; react?: boolean; restAnywhere?: boolean };

/** A piece at 1x, placed at (x, y) on the 260 x 200 stage and scaled by s (Figma's scale for that card). */
function Piece({ x, y, s, w, tone, className = "", style, children, ...rest }: { x: number; y: number; s: number; w?: number; tone?: Tone; className?: string; style?: CSSProperties; children: ReactNode; "data-on"?: string; "data-gone"?: string }) {
  return (
    <div className={`mtt-piece ${tone ? toneClass(tone) : ""} ${className}`} style={{ left: x, top: y, width: w, transform: `scale(${s})`, ...style }} {...rest}>
      {children}
    </div>
  );
}

/** The Windows pointer (the Every screen sheet's), drawn at 0.7 on the stage; cards.css moves it per step. */
function Pointer() {
  return (
    <span className="mtt-cursor" aria-hidden>
      <svg width={16} height={22} viewBox="0 0 16 22">
        <path d="M1 1v17l4.5-4.2 3 6.7 3-1.4-3-6.5H14L1 1Z" fill="#f4f1ea" stroke="#0f1217" strokeWidth={1.2} strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/* ---------- Scenes (s = 16/27): the Scene keys pill; the wallpaper and accent go round the seven ---------- */

/** Desktop, then the seven Scenes, then back to the desktop. */
export const SCENES_LOOP = { durs: [2200, 1700, 1700, 1700, 1700, 1700, 1700, 1700], react: true, restAnywhere: true } as const;
const NAMES = [SCENE_BY_ID.desktop, ...SCENES].map((s) => ({ id: s.id, name: s.id === "desktop" ? "Desktop" : s.name, accent: s.accent, chip: s.chipLight, ink: s.onChip }));

/**
 * The wallpapers behind the Scenes card: each Scene's card-sized file, layered
 * in key order, and the section's lake on top for the desktop. Each fades in
 * over the one before it (cards.css), so nothing between them shows through.
 * Only three are in the page at a time: the one before (under the fade), the
 * one showing, and the next (loading, at opacity 0, so it can fade in). Under
 * reduced motion, only the still Scene's. Nothing loads until the card runs.
 */
export const ScenesBack = memo(function ScenesBack({ step, still = false }: { step: number; still?: boolean }) {
  const n = SCENES.length;
  const keep = (i: number) => (still ? i === step : i === step || i === step + 1 || i === step - 1 || (step === 0 && i === n) || (step === n && i === 1));
  return (
    <>
      {SCENES.map((s, i) => (keep(i + 1) ? <span key={s.id} className="mtt-sw" data-i={i + 1} style={{ background: wallpaperCss(s, "card") }} /> : null))}
      {/* eslint-disable-next-line @next/next/no-img-element -- the section's own wallpaper, already loaded */}
      <img src={LAKE} alt="" width={960} height={600} decoding="async" draggable={false} className="mtt-wall mtt-sw-lake" />
    </>
  );
});

/** The keys pill in one tone: dark glass for the darker wallpapers, light for the light ones (Focus, Chill, Create). */
function KeysPill({ tone, on, gone }: { tone: Tone; on: boolean; gone: boolean }) {
  return (
    <Piece x={17} y={86} s={16 / 27} tone={tone} className="mtt-keys-tone" data-on={on ? "" : undefined} data-gone={gone ? "" : undefined}>
      <div className="kg mtt-keys flex items-center gap-1 rounded-2xl py-1.5 pl-1.5 pr-3">
        {/* The current Scene's name on its accent chip: one chip per Scene, stacked; the one on shows. */}
        <span className="grid">
          {NAMES.map((n, i) => (
            <span
              key={n.id}
              className="mtt-keys-on mtt-keys-chip rounded-[11px] px-3 py-1.5 text-center [grid-area:1/1]"
              data-i={i}
              style={{ "--kd-accent-chip": tone === "dark" ? darkMark(n.accent) : n.chip, "--kd-accent-on": tone === "dark" ? "#16181b" : n.ink, "--kd-accent-chip-l": n.chip, "--kd-accent-on-l": n.ink, "--kd-accent-chip-d": darkMark(n.accent), "--kd-accent-on-d": "#16181b" } as CSSProperties}
            >
              {n.name}
            </span>
          ))}
        </span>
        <span className="relative flex gap-1">
          {/* The brighter well under the current key slides from key to key. */}
          <span className="mtt-keys-well absolute left-0 top-0 h-8 w-[30px] rounded-[9px]" />
          {SCENES.map((s) => (
            <span key={s.id} className="relative flex h-8 w-[30px] flex-col items-center justify-center gap-[3px] rounded-[9px]">
              <span className="mtt-keys-n">{s.key}</span>
              <span className="h-[5px] w-[5px] rounded-full" style={{ background: s.accent }} />
            </span>
          ))}
        </span>
        <span className="mtt-keys-hint whitespace-nowrap">Alt + key</span>
      </div>
    </Piece>
  );
}

/**
 * The pill takes the tone of the wallpaper behind it, as the dock does: the
 * two tones are two pills, crossfading (opacity, 200 ms) as the wallpaper
 * changes. `step` is the Scene showing (0 the desktop, which is dark). A
 * pill that was off for the step before too is hidden outright (visibility),
 * so its glass is neither painted nor blurred.
 */
const lightAt = (step: number) => step > 0 && toneOf(SCENES[step - 1].id) === "light";

export const ScenesArt = memo(function ScenesArt({ step, still = false }: { step: number; still?: boolean }) {
  const light = lightAt(step);
  const before = still ? light : lightAt((step + NAMES.length - 1) % NAMES.length);
  return (
    <>
      <KeysPill tone="dark" on={!light} gone={light && before} />
      <KeysPill tone="light" on={light} gone={!light && !before} />
    </>
  );
});

/* ---------- Island (s = 1): the hero's Island and its morph, going round five states ---------- */

const MOMENTS = ["music", "timer", "charging", "app", "dnd"] as const;
export const ISLAND_LOOP: Loop = { durs: [3200, 2400, 2400, 2000, 2400], still: "0", react: true, restAnywhere: true };

function Moment({ k }: { k: (typeof MOMENTS)[number] }) {
  if (k === "timer") return <MomentTimer />;
  if (k === "charging") return <MomentCharging />;
  if (k === "app") return <MomentApp app="figma" />;
  if (k === "dnd") return <MomentDnd />;
  return <MomentMusic />;
}

export const IslandArt = memo(function IslandArt({ step, reduced }: { step: number; reduced: boolean }) {
  const k = MOMENTS[Math.max(0, step)];
  return (
    <div className="mtt-piece kt-light flex w-[260px] justify-center" style={{ left: 0, top: 78 }}>
      {/* kit/IslandShell: the 3-slice glass morphs (transform), the moments crossfade (opacity). */}
      <IslandShell momentKey={k} reduced={reduced} skin="kit">
        <Moment k={k} />
      </IslandShell>
    </div>
  );
});

/* ---------- Search in the dock: "fig" typed into the field, then the results on it ----------
   Round 25c (owner: no scaled-down screens): a simplified field and three results drawn at their
   real size on the 260 x 200 stage, every label 11 px or more. */

/** The results for "fig" (its rest, and the still), cleared to an empty field, then f, fi, fig typed and the results again. */
export const SEARCH_LOOP: Loop = { durs: [3400, 1500, 170, 170, 380], still: "0" };

const RESULTS: { icon: ReactNode; name: string; hint: string; on?: boolean }[] = [
  // eslint-disable-next-line @next/next/no-img-element -- the app's real logo, a static SVG
  { icon: <img src="/icons/figma.svg" alt="" width={16} height={16} className="h-4 w-4 object-contain" />, name: "Figma", hint: "App", on: true },
  { icon: <DocumentText16Regular className="h-4 w-4" />, name: "fieldnote-brand.fig", hint: "File" },
  { icon: <Globe16Regular className="h-4 w-4" />, name: "Search the web", hint: "Web" },
];

export const SearchArt = memo(function SearchArt() {
  return (
    <>
      {/* The results, on their own glass above the field (a sibling, so its frost reads the wallpaper). */}
      <Piece x={14} y={22} s={1} w={232} tone="light">
        <div className="kg mtt-pop flex flex-col gap-0.5 rounded-[16px] p-1.5">
          {RESULTS.map((r) => (
            <div key={r.name} className={`flex h-8 items-center gap-2 rounded-[10px] px-2 ${r.on ? "bg-[var(--kt-well-strong)]" : ""}`}>
              {r.icon}
              <span className="mtt-label min-w-0 flex-1 truncate">{r.name}</span>
              <span className="mtt-caption shrink-0">{r.hint}</span>
            </div>
          ))}
        </div>
      </Piece>
      <Piece x={14} y={140} s={1} w={232} tone="dark">
        {/* The dock's search field, open: the Start mark, the query and its caret, Esc. */}
        <div className="kg flex h-11 items-center gap-2 rounded-[16px] pl-2.5 pr-2">
          <StartGlyph size={18} />
          <span className="h-5 w-px bg-[var(--ink-4)]" />
          <Search16Regular className="h-4 w-4 shrink-0" />
          {/* The query is drawn by cards.css per step (f, fi, fig), the caret after it; "Search" while empty. */}
          <span className="relative flex flex-1 items-center">
            <span className="mtt-field mtt-q" />
            <span className="mtt-caret h-[16px] w-[1.5px] bg-[var(--accent)]" />
            <span className="mtt-field mtt-ph absolute left-[6px] top-1/2 -translate-y-1/2 whitespace-nowrap">Search</span>
          </span>
          <span className="mtt-kbd rounded-md px-1.5 py-0.5">Esc</span>
        </div>
      </Piece>
    </>
  );
});

/* ---------- Control Center: four tiles switched one by one ----------
   Round 25c: a simplified panel at its real size. Each tile is the toggle (no switch inside):
   on, it fills with the accent; off, it is a plain well. Wi-Fi, Bluetooth, Do not disturb and
   Night light, then the volume and brightness bars. */

/** Do not disturb on, Night light on, Bluetooth off, then each back. The pointer rests on the next tile first. */
const CC_STATES: Pick<CCState, "wifi" | "bt" | "dnd" | "night">[] = [
  { wifi: true, bt: true, dnd: false, night: false },
  { wifi: true, bt: true, dnd: true, night: false },
  { wifi: true, bt: true, dnd: true, night: true },
  { wifi: true, bt: false, dnd: true, night: true },
  { wifi: true, bt: false, dnd: false, night: true },
  { wifi: true, bt: false, dnd: false, night: false },
];
export const CC_LOOP: Loop = { durs: [2000, 1400, 1400, 1600, 1200, 1200], still: "0", react: true };

/** Round 32: the Control Center's system glyphs are Kaleo's own, Regular weight (design/system-glyphs). */
const reg16 = (name: SysName<"reg16">) =>
  function Reg16({ className }: { className?: string }) {
    return <SysGlyph set="reg16" name={name} className={className} />;
  };

const TILES: { key: "wifi" | "bt" | "dnd" | "night"; name: string; Icon: ComponentType<{ className?: string }>; on: string; off: string }[] = [
  { key: "wifi", name: "Wi-Fi", Icon: reg16("wi-fi-4"), on: "Home", off: "Off" },
  { key: "bt", name: "Bluetooth", Icon: reg16("bluetooth-on"), on: "On", off: "Off" },
  { key: "dnd", name: "Do not disturb", Icon: reg16("bell-off"), on: "On", off: "Off" },
  { key: "night", name: "Night light", Icon: reg16("night-light-default"), on: "On", off: "Off" },
];
const Speaker = reg16("speaker-2");

function Bar({ Icon, value }: { Icon: ComponentType<{ className?: string }>; value: number }) {
  return (
    <div className="flex h-5 items-center gap-2 px-1">
      <Icon className="h-4 w-4 shrink-0" />
      <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--kt-track)]">
        <span className="absolute inset-y-0 left-0 rounded-full bg-[var(--ink)]" style={{ width: `${value}%` }} />
      </span>
    </div>
  );
}

export const ControlArt = memo(function ControlArt({ step, reduced }: { step: number; reduced: boolean }) {
  const s = CC_STATES[Math.max(0, step)];
  return (
    <>
      <Piece x={14} y={12} s={1} w={232} tone="light">
        <div className="kg flex flex-col gap-2 rounded-[18px] p-2.5">
          <div className="grid grid-cols-2 gap-2">
            {TILES.map(({ key, name, Icon, on, off }) => (
              // The whole tile is the toggle: its fill and its text change with the state (crossfade in cards.css).
              <div key={key} className="mtt-tile relative h-[52px] rounded-[12px]" data-on={s[key] ? "" : undefined}>
                <span className="mtt-tile-on absolute inset-0 rounded-[12px]" />
                <span className="relative flex h-full flex-col justify-center gap-1 px-2">
                  <span className="flex items-center justify-between gap-1">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="mtt-caption mtt-tile-state">{s[key] ? on : off}</span>
                  </span>
                  <span className="mtt-label truncate">{name}</span>
                </span>
              </div>
            ))}
          </div>
          <Bar Icon={Speaker} value={64} />
          <Bar Icon={BrightnessHigh16Regular} value={90} />
        </div>
      </Piece>
      {!reduced && <Pointer />}
    </>
  );
});

/* ---------- Tray (s = 0.9463): Hidden icons; Slack is dragged out to the dock and pinned ---------- */

/** Rest, the pointer comes, picks Slack up, drags it down to the dock, drops it (pinned). */
export const TRAY_LOOP: Loop = { durs: [1600, 650, 350, 1100, 1700], still: "3" };

const TRAY: (string | null)[] = ["/icons/discord.svg", "/icons/steam.svg", "/icons/obs.svg", null, "/logos/docker.svg", "/logos/github.svg", "/logos/google-meet.svg", "/logos/spotify.svg"];

export const TrayArt = memo(function TrayArt() {
  return (
    <>
      <Piece x={28} y={16} s={0.9463} w={216} tone="light">
        <div className="kg flex flex-col gap-3 rounded-[20px] p-4">
          <div className="flex items-center gap-2">
            <span className="mtt-title">Hidden icons</span>
            <span className="flex-1" />
            <span className="mtt-label mtt-count text-[var(--ink-2)]" />
          </div>
          <div className="flex flex-wrap gap-2">
            {TRAY.map((src, i) =>
              src ? (
                <span key={src} className="grid h-10 w-10 place-items-center rounded-lg bg-[var(--kt-well)]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- real app and service logos, static SVGs */}
                  <img src={src} alt="" width={20} height={20} className={`h-5 w-5 object-contain ${src.endsWith("github.svg") ? "mtt-mono" : ""}`} />
                </span>
              ) : (
                <span key={`slot-${i}`} className="mtt-slot h-10 w-10 rounded-lg" />
              ),
            )}
          </div>
          <p className="mtt-caption grid text-[var(--ink-2)]">
            <span className="mtt-tray-say [grid-area:1/1]" data-say="rest">
              Drag an icon to the dock to pin it
            </span>
            <span className="mtt-tray-say [grid-area:1/1]" data-say="drag">
              Drop on the dock to pin Slack
            </span>
            <span className="mtt-tray-say [grid-area:1/1]" data-say="done">
              Slack is pinned to the dock
            </span>
          </p>
        </div>
        {/* Slack: in the slot at rest (the slot's dashed outline shows once it is lifted), then dragged out. */}
        <span className="mtt-ghost absolute grid h-10 w-10 place-items-center rounded-lg" style={{ left: 160, top: 46 }}>
          <span className="mtt-ghost-lift absolute inset-0 rounded-lg" />
          {/* eslint-disable-next-line @next/next/no-img-element -- the service's logo, a static SVG */}
          <img src="/logos/slack.svg" alt="" width={20} height={20} className="relative h-5 w-5" />
        </span>
      </Piece>
      <Pointer />
    </>
  );
});

/* ---------- Notifications (s = 0.6333): toasts rise from the dock and leave, one after the other ---------- */

/** Slack in, its countdown runs, out; then Teams the same. Motion spec 392:21289 (toast in and out). */
export const NOTE_LOOP: Loop = { durs: [3800, 600, 3800, 600], still: "still" };

function ToastCard({ id, logo, app, title, body, actions }: { id: string; logo: string; app: string; title: string; body: string; actions: [string, string] }) {
  return (
    <div className="kg mtt-toast flex flex-col gap-3 self-end rounded-[20px] p-4 [grid-area:1/1]" data-toast={id}>
      <div className="flex items-start gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--kt-well)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- the service's logo, a static SVG */}
          <img src={logo} alt="" width={20} height={20} className="h-5 w-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="mtt-caption flex text-[var(--ink-2)]">
            <span>{app}</span>
            <span className="flex-1" />
            <span>now</span>
          </div>
          <p className="mtt-title">{title}</p>
          <p className="mtt-label text-[var(--ink-2)]">{body}</p>
        </div>
      </div>
      <div className="flex gap-2">
        {actions.map((a) => (
          <span key={a} className="mtt-label flex-1 rounded-[10px] bg-[var(--kt-well)] px-3 py-2 text-center">
            {a}
          </span>
        ))}
      </div>
      <span className="relative block h-0.5 overflow-hidden rounded-[1px] bg-[var(--kt-track)]">
        <span className="mtt-toast-time absolute inset-0 rounded-[1px]" />
      </span>
    </div>
  );
}

export const NotificationArt = memo(function NotificationArt() {
  return (
    <Piece x={16} y={48} s={0.6333} w={360} tone="light">
      <div className="grid">
        <ToastCard id="a" logo="/logos/slack.svg" app="Slack" title="Maya in #launch" body="Pricing page copy is in. Can you check the refund line before 18:00 so we can ship it with the build?" actions={["Reply", "Mark as read"]} />
        <ToastCard id="b" logo="/logos/microsoft-teams.svg" app="Microsoft Teams" title="Theo Park" body="Can you share the dock screenshots before standup?" actions={["Reply", "Mark as read"]} />
      </div>
    </Piece>
  );
});

/* ---------- Window previews: three windows over the dock, the pointer hovering one, then the next ----------
   Round 25c: simplified window cards at their real size (titles 11 px), each a page sketch, not
   a shrunk screenshot; the dock's Chrome under them. */

/** Docs, Inbox, Docs, Notes. */
export const PREVIEWS_LOOP: Loop = { durs: [1800, 1400, 1300, 1400], still: "0" };

type Bar = [x: number, y: number, w: number, h: number];
const WINDOWS: { title: string; bars: Bar[] }[] = [
  { title: "Notes", bars: [[6, 6, 40, 6], [6, 16, 56, 3], [6, 23, 48, 3], [6, 32, 26, 16], [36, 32, 26, 16]] },
  { title: "Docs", bars: [[6, 6, 18, 42], [28, 6, 34, 5], [28, 15, 30, 3], [28, 22, 32, 3], [28, 29, 22, 3]] },
  { title: "Inbox", bars: [[6, 6, 56, 4], [6, 15, 56, 4], [6, 24, 56, 4], [6, 33, 56, 4], [6, 42, 40, 4]] },
];

export const PreviewsArt = memo(function PreviewsArt({ reduced }: { reduced: boolean }) {
  return (
    <>
      <Piece x={11} y={22} s={1} w={238} tone="light">
        <div className="kg relative flex items-start gap-[5px] rounded-[16px] p-1.5">
          {/* The hover well slides from window to window (translateX); each window's close button fades in under it. */}
          <span className="mtt-hover absolute left-1.5 top-1.5 h-[88px] w-[72px] rounded-[10px] bg-[var(--kt-well-strong)]" />
          {WINDOWS.map((w, i) => (
            <div key={w.title} className="relative flex w-[72px] flex-col gap-1 rounded-[10px] p-1" data-win={i}>
              <div className="flex h-4 items-center gap-1">
                {/* eslint-disable-next-line @next/next/no-img-element -- the app's real logo, a static SVG */}
                <img src="/icons/chrome.svg" alt="" width={12} height={12} className="h-3 w-3 shrink-0" />
                <span className="mtt-caption min-w-0 flex-1 truncate text-[var(--ink)]">{w.title}</span>
                <span className="mtt-win-x grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full bg-[var(--kt-well-strong)]">
                  <Dismiss12Regular className="h-2.5 w-2.5" />
                </span>
              </div>
              <div className="mtt-thumb relative h-[54px] w-[64px] overflow-hidden rounded-[6px]">
                {w.bars.map(([x, y, bw, bh], j) => (
                  <span key={j} className="absolute rounded-[2px] bg-[var(--kt-track)]" style={{ left: x, top: y, width: bw, height: bh }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Piece>
      {/* The dock under them: Chrome lit, with three windows open. */}
      <Piece x={74} y={146} s={1} w={112} tone="light">
        <div className="kg flex h-11 items-center justify-center gap-1 rounded-[16px] px-1.5">
          {(["vscode", "chrome", "spotify"] as const).map((a) => (
            <span key={a} className={`relative grid h-8 w-8 place-items-center rounded-[10px] ${a === "chrome" ? "bg-[var(--kt-well-strong)]" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- the apps' real logos, static SVGs */}
              <img src={`/icons/${a}.svg`} alt="" width={20} height={20} className="h-5 w-5" />
              {a === "chrome" && <span className="absolute bottom-0.5 h-[3px] w-3 rounded-full bg-[var(--accent)]" />}
            </span>
          ))}
        </div>
      </Piece>
      {!reduced && <Pointer />}
    </>
  );
});

/* ---------- Every screen: a full dock on the main screen, a compact one on the other, and auto-hide ----------
   Round 25c: two screens drawn simply (a wallpaper wash, a dock made of plain tiles), labels on
   glass chips at 11 px. The main screen's dock slides away and back: auto-hide, with the 4 px edge
   that brings it up again. Still under reduced motion (the dock shown). */

/** The dock shown, then hidden (auto-hide), then back. */
export const SCREENS_LOOP: Loop = { durs: [2600, 2000], still: "0" };

function Tiles({ n, size }: { n: number; size: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="mtt-dock-tile shrink-0" style={{ width: size, height: size, borderRadius: size / 3.5 }} />
      ))}
    </>
  );
}

export function ScreensArt() {
  return (
    <>
      <Piece x={10} y={26} s={1} w={240} tone="light">
        <div className="relative h-[150px] w-[240px]">
          {/* Main screen: 150 x 94, the full dock. */}
          <div className="mtt-screen absolute left-0 top-0 h-[94px] w-[150px] overflow-hidden rounded-[8px]">
            <span className="mtt-screen-wash absolute inset-0" />
            <span className="mtt-dock-bar mtt-autohide absolute bottom-[6px] left-1/2 flex h-[18px] -translate-x-1/2 items-center gap-[3px] rounded-[7px] px-[4px]">
              <Tiles n={7} size={11} />
            </span>
            <span className="mtt-hot absolute inset-x-0 bottom-0 h-1 bg-[var(--accent)]" />
          </div>
          <span className="mtt-stand absolute left-[65px] top-[94px] h-2 w-5" />
          {/* Other screen: 80 x 50, the compact dock. */}
          <div className="mtt-screen absolute left-[160px] top-[22px] h-[50px] w-[80px] overflow-hidden rounded-[6px]">
            <span className="mtt-screen-wash absolute inset-0" />
            <span className="mtt-dock-bar absolute bottom-[4px] left-1/2 flex h-[12px] -translate-x-1/2 items-center gap-[2px] rounded-[5px] px-[3px]">
              <Tiles n={3} size={7} />
            </span>
          </div>
          <span className="mtt-stand absolute left-[192px] top-[72px] h-2 w-4" />
        </div>
      </Piece>
      <Piece x={10} y={134} s={1} w={240} tone="light">
        <div className="flex items-start justify-between gap-2">
          <span className="kg mtt-chip grid whitespace-nowrap rounded-[10px] px-2 py-1">
            <span className="mtt-caption mtt-say text-[var(--ink)] [grid-area:1/1]" data-say="0">
              Main screen: full dock
            </span>
            <span className="mtt-caption mtt-say text-[var(--ink)] [grid-area:1/1]" data-say="1">
              Full screen: hidden
            </span>
          </span>
          <span className="kg mtt-chip shrink-0 rounded-[10px] px-2 py-1">
            <span className="mtt-caption whitespace-nowrap text-[var(--ink)]">Others: compact</span>
          </span>
        </div>
      </Piece>
    </>
  );
}
