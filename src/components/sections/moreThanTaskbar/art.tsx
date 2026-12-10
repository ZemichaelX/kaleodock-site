"use client";

import { Dismiss16Regular, Note16Regular, Search16Regular } from "@fluentui/react-icons";
import { MotionConfig } from "framer-motion";
import { memo, useRef, type CSSProperties, type ReactNode } from "react";
import { StartGlyph } from "@/components/icons";
import { DockFaceChip } from "@/components/dock/DockFace";
import { IslandShell } from "@/components/kit/IslandShell";
import { DOCK_SIZES } from "@/lib/dockSetup";
import { Panel } from "@/components/sections/control/Panel";
import { INITIAL, type CCState } from "@/components/sections/control/model";
import { MomentApp, MomentCharging, MomentDnd, MomentMusic, MomentTimer } from "@/components/sections/teaser/island";
import { darkMark, toneClass, toneOf, type Tone } from "@/components/sections/teaser/tone";
import { SCENES, SCENE_BY_ID, wallpaperCss } from "@/lib/scenes";

/**
 * The eight small pictures in "More than a taskbar" (Figma 478:30104). Each is
 * the real piece of UI drawn at its own size (1x, as in the dock and the
 * desktop) and scaled down to the size the frame shows it at, so rims, type
 * and spacing shrink together as they do in Figma. Every piece sits on a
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
const NAMES = [SCENE_BY_ID.desktop, ...SCENES].map((s) => ({ id: s.id, name: s.id === "desktop" ? "Desktop" : s.name, accent: s.accent, chip: s.accentChip, ink: s.accentInk }));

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
              style={{ "--kd-accent-chip": tone === "dark" ? darkMark(n.accent) : n.chip, "--kd-accent-on": tone === "dark" ? "#16181b" : n.ink } as CSSProperties}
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

/* ---------- Search in the dock (s = 0.496): "fig" typed into the field, then the results on it ---------- */

/** The results for "fig" (its rest, and the still), cleared to an empty field, then f, fi, fig typed and the results again. */
export const SEARCH_LOOP: Loop = { durs: [3400, 1500, 170, 170, 380], still: "0" };

const RESULTS: { group?: string; icon: ReactNode; name: string; hint: string; on?: boolean }[] = [
  // eslint-disable-next-line @next/next/no-img-element -- the app's real logo, a static SVG
  { group: "Apps", icon: <img src="/icons/figma.svg" alt="" width={24} height={24} className="h-6 w-6 object-contain p-[2px]" />, name: "Figma", hint: "Enter", on: true },
  { group: "Files", icon: <Note16Regular className="h-6 w-6" />, name: "fieldnote-brand.fig", hint: "Downloads" },
  { icon: <Note16Regular className="h-6 w-6" />, name: "fig-export-notes.md", hint: "Documents" },
  { group: "Web", icon: <Search16Regular className="h-6 w-6" />, name: "Search the web for “fig”", hint: "Ctrl Enter" },
];

export const SearchArt = memo(function SearchArt() {
  return (
    <>
      {/* The results, on their own glass above the field (a sibling, so its frost reads the wallpaper). */}
      <Piece x={26.83 + 60 * 0.496} y={149.85 - 264 * 0.496} s={0.496} w={294} tone="light">
        <div className="kg mtt-results mtt-pop flex flex-col gap-0.5 px-2 pb-14 pt-2">
          {RESULTS.map((r) => (
            <div key={r.name}>
              {r.group && <p className="mtt-results-group pb-1 pl-2.5 pt-2">{r.group}</p>}
              <div className={`flex items-center gap-2.5 rounded-[14px] px-2.5 py-2 ${r.on ? "bg-[var(--kt-well)]" : ""}`}>
                {r.icon}
                <span className="mtt-results-name whitespace-nowrap">{r.name}</span>
                <span className="flex-1" />
                <span className="mtt-results-hint shrink-0 whitespace-nowrap">{r.hint}</span>
              </div>
            </div>
          ))}
        </div>
      </Piece>
      <Piece x={26.83} y={149.85} s={0.496} w={1376} tone="dark">
        {/* Round 24b (C): the hero's dock bar and chips (dock/DockFace), with the search field open over its apps. */}
        <div className="kdock is-wide kd-face relative flex h-[62px] items-center py-[9px] pl-[11px] pr-[9px]" data-leg-ink="light" inert>
          <span className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
            <span className="kdock-glass absolute inset-0 rounded-[24px]" />
          </span>
          <span className="dock-sep absolute left-[72px] top-2 h-px w-[270px]" />
          <span className="grid h-11 w-11 place-items-center">
            <StartGlyph size={26} />
          </span>
          <span className="ml-1.5 flex h-11 w-[294px] items-center gap-2 rounded-b-[14px] pl-3 pr-1.5">
            <Search16Regular className="h-[18px] w-[18px] shrink-0" />
            {/* The query is drawn by cards.css per step (f, fi, fig), the caret after it; "Search" while empty. */}
            <span className="relative flex items-center">
              <span className="mtt-field mtt-q" />
              <span className="mtt-caret h-[18px] w-[1.5px] bg-[var(--accent)]" />
              <span className="mtt-field mtt-ph absolute left-[6px] top-1/2 -translate-y-1/2 whitespace-nowrap">Search</span>
            </span>
            <span className="flex-1" />
            <span className="mtt-kbd rounded-lg px-2 py-1">Esc</span>
          </span>
          <span className="dock-sep absolute left-[368px] top-[17px] h-7 w-px" />
          {/* The dock's widgets past the field: the frame crops after Focus, a wider card shows the next two. */}
          <span className="absolute left-[383px] top-[11px] flex gap-1.5">
            <DockFaceChip id="pomodoro" scene="desktop" m={DOCK_SIZES.M} />
            <DockFaceChip id="calendar" scene="desktop" m={DOCK_SIZES.M} />
            <DockFaceChip id="nowplaying" scene="desktop" m={DOCK_SIZES.M} />
          </span>
        </div>
      </Piece>
    </>
  );
});

/* ---------- Control Center (s = 0.4612): the live site's panel, its tiles switched one by one ---------- */

/** Do not disturb on, Night light on, Bluetooth off, then each back. The pointer rests on the next tile first. */
const CC_STATES: CCState[] = [
  INITIAL,
  { ...INITIAL, dnd: true },
  { ...INITIAL, dnd: true, night: true },
  { ...INITIAL, dnd: true, night: true, bt: false },
  { ...INITIAL, night: true, bt: false },
  { ...INITIAL, bt: false },
];
export const CC_LOOP: Loop = { durs: [2000, 1400, 1400, 1600, 1200, 1200], still: "0", react: true };

const noop = () => {};

export const ControlArt = memo(function ControlArt({ step, reduced }: { step: number; reduced: boolean }) {
  const first = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Piece x={52} y={16} s={0.4612} w={340} tone="light">
        {/* The same panel as the dock's and the Everyday section's, inert; its tiles crossfade and settle (transform, opacity). */}
        <div className="kg w-[340px] rounded-[20px]" inert>
          {/* The tiles' accent layers, faces and switches move in CSS (on the compositor). The glyphs'
              springs would run in script every frame: in this small copy their moves cut to the end
              and only their fades play. */}
          <MotionConfig reducedMotion="always">
            <Panel s={CC_STATES[Math.max(0, step)]} dispatch={noop} firstRef={first} />
          </MotionConfig>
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

/* ---------- Window previews (s = 0.3239): three Chrome windows, the pointer hovering one, then the next ---------- */

/** Docs (the frame's), Inbox, Docs, Pricing. */
export const PREVIEWS_LOOP: Loop = { durs: [1800, 1400, 1300, 1400], still: "0" };

type Bar = [x: number, y: number, w: number, h: number];
const WINDOWS: { title: string; bars: Bar[] }[] = [
  { title: "Pricing - Fieldnote", bars: [[12, 26, 120, 10], [12, 44, 176, 6], [12, 56, 150, 6], [12, 76, 84, 36], [104, 76, 84, 36]] },
  { title: "Docs - Fieldnote", bars: [[12, 26, 60, 90], [80, 26, 108, 8], [80, 40, 90, 6], [80, 52, 100, 6], [80, 64, 70, 6]] },
  { title: "Inbox", bars: [[12, 26, 176, 8], [12, 42, 176, 8], [12, 58, 176, 8], [12, 74, 176, 8], [12, 90, 120, 8]] },
];

export const PreviewsArt = memo(function PreviewsArt({ reduced }: { reduced: boolean }) {
  return (
    <>
      <Piece x={16} y={68} s={0.3239} tone="light">
        <div className="kg relative flex items-start gap-3 rounded-[20px] p-4">
          {/* The hover well slides from window to window (translateX); each window's close button fades in under it. */}
          <span className="mtt-hover absolute left-4 top-4 h-[168px] w-[216px] rounded-xl bg-[var(--kt-well)]" />
          {WINDOWS.map((w, i) => (
            <div key={w.title} className="relative flex w-[216px] flex-col gap-2 rounded-xl p-2" data-win={i}>
              <div className="flex h-5 items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- the app's real logo, a static SVG */}
                <img src="/icons/chrome.svg" alt="" width={16} height={16} className="h-4 w-4 shrink-0" />
                <span className="mtt-label min-w-0 flex-1 truncate">{w.title}</span>
                <span className="mtt-win-x grid h-5 w-5 shrink-0 place-items-center rounded-[10px] bg-[var(--kt-well)]">
                  <Dismiss16Regular className="h-4 w-4" />
                </span>
              </div>
              <div className="mtt-thumb relative h-[124px] w-[200px] overflow-hidden rounded">
                <span className="absolute inset-x-0 top-0 h-3.5 bg-[var(--kt-well)]" />
                {w.bars.map(([x, y, bw, bh], j) => (
                  <span key={j} className="absolute rounded-[2px] bg-[var(--kt-well)]" style={{ left: x, top: y, width: bw, height: bh }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Piece>
      {!reduced && <Pointer />}
    </>
  );
});

/* ---------- Every screen (s = 0.1583): the multi-monitor and full-screen spec sheet, small ---------- */

function Screen({ x, y, w, h, dark, children }: { x: number; y: number; w: number; h: number; dark?: boolean; children?: ReactNode }) {
  return (
    <div className="mtt-screen absolute overflow-hidden rounded-[10px]" style={{ left: x, top: y, width: w, height: h }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the section's own wallpaper, already loaded by the other cards */}
      {!dark && <img src={LAKE} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      {dark && <span className="absolute inset-0 bg-[#0f1217]" />}
      {children}
    </div>
  );
}

const MiniDock = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => <span className="mtt-minidock absolute" style={{ left: x, top: y, width: w, height: h, borderRadius: h / 2 }} />;

function SpecRows({ x, y, label, text, rows }: { x: number; y: number; label: number; text: number; rows: [string, string][] }) {
  return (
    <div className="absolute flex flex-col gap-2" style={{ left: x, top: y }}>
      {rows.map(([k, v]) => (
        <div key={k} className="flex gap-2">
          <span className="shrink-0 text-[var(--kd-ink-primary)]" style={{ width: label }}>
            {k}
          </span>
          <span className="shrink-0 text-[var(--kd-ink-secondary)]" style={{ width: text }}>
            {v}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ScreensArt() {
  return (
    <Piece x={16} y={45} s={0.15833} w={1440}>
      <div className="mtt-sheet relative h-[700px] w-[1440px] overflow-hidden rounded-3xl">
        <p className="mtt-sheet-title absolute left-12 top-10">Multi-monitor</p>
        <Screen x={48} y={96} w={380} h={238}>
          <MiniDock x={14} y={208} w={340} h={18} />
        </Screen>
        <Screen x={448} y={116} w={300} h={188}>
          <MiniDock x={69} y={162} w={150} h={14} />
        </Screen>
        <p className="absolute left-12 top-[346px] w-[380px]">Main screen: full dock</p>
        <p className="absolute left-[448px] top-[316px] w-[300px]">Other screens: compact dock, apps on that screen only</p>
        <SpecRows
          x={48}
          y={420}
          label={110}
          text={560}
          rows={[
            ["Show dock on", "Main screen only, or every screen. Default: every screen, compact on the others."],
            ["Widgets", "Only on the main screen dock. The Island follows the screen with the active window."],
            ["Moving", "Drag a window to another screen and its icon moves to that dock."],
          ]}
        />
        <p className="mtt-sheet-title absolute left-[820px] top-10">Full screen</p>
        <Screen x={820} y={96} w={280} h={175} dark>
          <span className="absolute h-9 w-9 rounded-full bg-[#f4f1ea]" style={{ left: 116, top: 64 }} />
        </Screen>
        <Screen x={1120} y={96} w={280} h={175} dark>
          <MiniDock x={14} y={145} w={240} h={18} />
          <span className="absolute inset-x-0 bottom-0 h-1 bg-[var(--accent)]" />
          <svg className="absolute" style={{ left: 164, top: 144 }} width={16} height={22} viewBox="0 0 16 22" aria-hidden>
            <path d="M1 1v17l4.5-4.2 3 6.7 3-1.4-3-6.5H14L1 1Z" fill="#f4f1ea" stroke="#0f1217" strokeWidth={1.2} strokeLinejoin="round" />
          </svg>
        </Screen>
        <p className="absolute left-[820px] top-[283px] w-[280px]">A full-screen app or game: the dock hides</p>
        <p className="absolute left-[1120px] top-[283px] w-[280px]">Rest on the bottom edge for 300 ms: it slides up</p>
        <SpecRows
          x={820}
          y={380}
          label={96}
          text={460}
          rows={[
            ["Hide when", "An app is full screen, or a game runs in exclusive mode. Game Scene can keep it hidden on every window."],
            ["Reveal", "Pointer rests on the edge for 300 ms, or Win. The 4 px edge is the only hot zone."],
            ["Hide again", "1 s after the pointer leaves the dock. Toasts wait in the list while hidden."],
            ["Motion", "Slide 24 and fade, 200 ms. Reduced motion: fade only."],
          ]}
        />
      </div>
    </Piece>
  );
}
