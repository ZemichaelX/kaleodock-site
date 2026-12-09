"use client";

import { Dismiss16Regular, Note16Regular, Pause16Filled, Search16Regular } from "@fluentui/react-icons";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { StartGlyph } from "@/components/icons";
import { Panel } from "@/components/sections/control/Panel";
import { INITIAL } from "@/components/sections/control/model";
import { IslandPill, MomentMusic } from "@/components/sections/teaser/island";
import { toneClass, type Tone } from "@/components/sections/teaser/tone";
import { SCENES } from "@/lib/scenes";

/**
 * The eight small pictures in "More than a taskbar" (Figma 478:30104). Each is
 * the real piece of UI drawn at its own size (1x, as in the dock and the
 * desktop) and scaled down to the size the frame shows it at, so rims, type
 * and spacing shrink together as they do in Figma. Every piece sits on a
 * 260 x 200 stage, centred in the card's picture well (the frame's well is
 * 260 wide at 1440); a wider well shows more wallpaper around it.
 *
 * Pictures only: the card's heading and line say what each shows, so the
 * wells are hidden from screen readers and nothing in them takes focus.
 */

export const LAKE = "/sections/more-than-taskbar/lake.webp";

/** A piece at 1x, placed at (x, y) on the 260 x 200 stage and scaled by s (Figma's scale for that card). */
function Piece({ x, y, s, w, tone, className = "", style, children }: { x: number; y: number; s: number; w?: number; tone?: Tone; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <div className={`mtt-piece ${tone ? toneClass(tone) : ""} ${className}`} style={{ left: x, top: y, width: w, transform: `scale(${s})`, ...style }}>
      {children}
    </div>
  );
}

/* ---------- Scenes (s = 16/27): the Scene keys pill on the desktop ---------- */

export function ScenesArt({ current }: { current: string }) {
  return (
    <Piece x={17} y={86} s={16 / 27} tone="dark" style={{ "--accent": "var(--mtt-scene-mark)", "--kd-accent-chip": "var(--mtt-scene-mark)", "--kd-accent-on": "#16181b" } as CSSProperties}>
      <div className="kg mtt-keys flex items-center gap-1 rounded-2xl py-1.5 pl-1.5 pr-3">
        <span className="mtt-keys-on rounded-[11px] px-3 py-1.5">{current}</span>
        {SCENES.map((s) => (
          <span key={s.id} className="flex h-8 w-[30px] flex-col items-center justify-center gap-[3px] rounded-[9px]">
            <span className="mtt-keys-n">{s.key}</span>
            <span className="h-[5px] w-[5px] rounded-full" style={{ background: s.accent }} />
          </span>
        ))}
        <span className="mtt-keys-hint whitespace-nowrap">Alt + key</span>
      </div>
    </Piece>
  );
}

/* ---------- Island (s = 1): Music ---------- */

export function IslandArt() {
  return (
    <Piece x={29} y={78} s={1} tone="light">
      <IslandPill>
        <MomentMusic />
      </IslandPill>
    </Piece>
  );
}

/* ---------- Search in the dock (s = 0.496): the field open over the app icons, results on it ---------- */

const RESULTS: { group?: string; icon: ReactNode; name: string; hint: string; on?: boolean }[] = [
  // eslint-disable-next-line @next/next/no-img-element -- the app's real logo, a static SVG
  { group: "Apps", icon: <img src="/icons/figma.svg" alt="" width={24} height={24} className="h-6 w-6 object-contain p-[2px]" />, name: "Figma", hint: "Enter", on: true },
  { group: "Files", icon: <Note16Regular className="h-6 w-6" />, name: "fieldnote-brand.fig", hint: "Downloads" },
  { icon: <Note16Regular className="h-6 w-6" />, name: "fig-export-notes.md", hint: "Documents" },
  { group: "Web", icon: <Search16Regular className="h-6 w-6" />, name: "Search the web for “fig”", hint: "Ctrl Enter" },
];

function FocusRing() {
  // The Focus timer's ring: the round so far in the accent (18:24 left of 25 min).
  const r = 11;
  const c = 2 * Math.PI * r;
  return (
    <svg width={28} height={28} viewBox="0 0 28 28" className="shrink-0 -rotate-90" aria-hidden>
      <circle cx={14} cy={14} r={r} fill="none" stroke="var(--ink-4)" strokeWidth={3} />
      <circle cx={14} cy={14} r={r} fill="none" stroke="var(--accent)" strokeWidth={3} strokeLinecap="round" strokeDasharray={`${c * 0.74} ${c}`} />
    </svg>
  );
}

export function SearchArt() {
  return (
    <>
      {/* The results, on their own glass above the field (a sibling, so its frost reads the wallpaper). */}
      <Piece x={26.83 + 60 * 0.496} y={149.85 - 264 * 0.496} s={0.496} w={294} tone="light">
        <div className="kg mtt-results flex flex-col gap-0.5 px-2 pb-14 pt-2">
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
        <div className="kg mtt-dock relative flex h-[60px] items-center rounded-3xl py-2 pl-2.5 pr-2">
          <span className="absolute left-[72px] top-2 h-px w-[270px] bg-[var(--kt-line)]" />
          <span className="grid h-11 w-11 place-items-center">
            <StartGlyph size={26} />
          </span>
          <span className="ml-1.5 flex h-11 w-[294px] items-center gap-2 rounded-b-[14px] pl-3 pr-1.5">
            <Search16Regular className="h-[18px] w-[18px] shrink-0" />
            <span className="mtt-field">fig</span>
            <span className="h-[18px] w-[1.5px] bg-[var(--accent)]" />
            <span className="flex-1" />
            <span className="mtt-kbd rounded-lg px-2 py-1">Esc</span>
          </span>
          <span className="absolute left-[366px] top-4 h-7 w-px bg-[var(--kt-line)]" />
          {/* The dock's widgets past the field: the frame crops after Focus, a wider card shows the next two. */}
          <span className="absolute left-[377px] top-2.5 flex gap-1.5">
            <span className="kg flex h-10 items-center gap-2 rounded-[20px] pl-1.5 pr-3">
              <FocusRing />
              <span className="mtt-num">18:24</span>
            </span>
            <span className="kg flex h-10 items-center gap-2 rounded-[20px] pl-1.5 pr-3">
              <span className="flex h-8 w-[30px] flex-col items-center justify-center rounded-lg bg-[var(--kt-well-strong)]">
                <span className="mtt-caption -mb-0.5">SAT</span>
                <span className="mtt-title">5</span>
              </span>
              <span className="flex flex-col whitespace-nowrap">
                <span className="mtt-label">Call with Alex Morgan</span>
                <span className="mtt-caption">Now, until 22:00</span>
              </span>
            </span>
            <span className="kg flex h-10 items-center gap-2 rounded-[20px] pl-1.5 pr-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- the song's painted cover */}
              <img src="/painted/hero/low-tide-study.webp" alt="" width={28} height={28} className="h-7 w-7 rounded-full object-cover" />
              <span className="flex flex-col whitespace-nowrap">
                <span className="mtt-label">Low Tide Study</span>
                <span className="mtt-caption">Mara Ilse</span>
              </span>
              <Pause16Filled className="h-4 w-4" />
            </span>
          </span>
        </div>
      </Piece>
    </>
  );
}

/* ---------- Control Center (s = 0.4612): the live site's panel, still ---------- */

const noop = () => {};

export function ControlArt() {
  const first = useRef<HTMLButtonElement>(null);
  return (
    <Piece x={52} y={16} s={0.4612} w={340} tone="light">
      {/* The same panel as the dock's and the Everyday section's, at its first state, inert. */}
      <div className="kg w-[340px] rounded-[20px]" inert>
        <Panel s={INITIAL} dispatch={noop} firstRef={first} />
      </div>
    </Piece>
  );
}

/* ---------- Tray (s = 0.9463): Hidden icons, one dragged out ---------- */

const TRAY: (string | null)[] = ["/icons/discord.svg", "/icons/steam.svg", "/icons/obs.svg", null, "/logos/docker.svg", "/logos/github.svg", "/logos/google-meet.svg", "/logos/spotify.svg"];

export function TrayArt() {
  return (
    <Piece x={28} y={16} s={0.9463} w={216} tone="light">
      <div className="kg flex flex-col gap-3 rounded-[20px] p-4">
        <div className="flex items-center gap-2">
          <span className="mtt-title">Hidden icons</span>
          <span className="flex-1" />
          <span className="mtt-label text-[var(--ink-2)]">8</span>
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
        <p className="mtt-caption text-[var(--ink-2)]">Drop on the dock to pin Slack</p>
      </div>
    </Piece>
  );
}

/* ---------- Notifications (s = 0.6333): a toast from the dock ---------- */

export function NotificationArt() {
  return (
    <Piece x={16} y={48} s={0.6333} w={360} tone="light">
      <div className="kg flex flex-col gap-3 rounded-[20px] p-4">
        <div className="flex items-start gap-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--kt-well)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- the service's logo, a static SVG */}
            <img src="/logos/slack.svg" alt="" width={20} height={20} className="h-5 w-5" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="mtt-caption flex text-[var(--ink-2)]">
              <span>Slack</span>
              <span className="flex-1" />
              <span>now</span>
            </div>
            <p className="mtt-title">Maya in #launch</p>
            <p className="mtt-label text-[var(--ink-2)]">Pricing page copy is in. Can you check the refund line before 18:00 so we can ship it with the build?</p>
          </div>
        </div>
        <div className="flex gap-2">
          <span className="mtt-label flex-1 rounded-[10px] bg-[var(--kt-well)] px-3 py-2 text-center">Reply</span>
          <span className="mtt-label flex-1 rounded-[10px] bg-[var(--kt-well)] px-3 py-2 text-center">Mark as read</span>
        </div>
        <span className="relative block h-0.5 overflow-hidden rounded-[1px] bg-[var(--kt-track)]">
          <span className="mtt-toast-time absolute inset-y-0 left-0 w-[60%] rounded-[1px]" />
        </span>
      </div>
    </Piece>
  );
}

/* ---------- Window previews (s = 0.3239): three Chrome windows, the middle one hovered ---------- */

type Bar = [x: number, y: number, w: number, h: number];
const WINDOWS: { title: string; hover?: boolean; bars: Bar[] }[] = [
  { title: "Pricing - Fieldnote", bars: [[12, 26, 120, 10], [12, 44, 176, 6], [12, 56, 150, 6], [12, 76, 84, 36], [104, 76, 84, 36]] },
  { title: "Docs - Fieldnote", hover: true, bars: [[12, 26, 60, 90], [80, 26, 108, 8], [80, 40, 90, 6], [80, 52, 100, 6], [80, 64, 70, 6]] },
  { title: "Inbox", bars: [[12, 26, 176, 8], [12, 42, 176, 8], [12, 58, 176, 8], [12, 74, 176, 8], [12, 90, 120, 8]] },
];

export function PreviewsArt() {
  return (
    <Piece x={16} y={68} s={0.3239} tone="light">
      <div className="kg flex items-start gap-3 rounded-[20px] p-4">
        {WINDOWS.map((w) => (
          <div key={w.title} className={`flex w-[216px] flex-col gap-2 rounded-xl p-2 ${w.hover ? "bg-[var(--kt-well)]" : ""}`}>
            <div className="flex h-5 items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- the app's real logo, a static SVG */}
              <img src="/icons/chrome.svg" alt="" width={16} height={16} className="h-4 w-4 shrink-0" />
              <span className="mtt-label min-w-0 flex-1 truncate">{w.title}</span>
              {w.hover && (
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-[10px] bg-[var(--kt-well)]">
                  <Dismiss16Regular className="h-4 w-4" />
                </span>
              )}
            </div>
            <div className="mtt-thumb relative h-[124px] w-[200px] overflow-hidden rounded">
              <span className="absolute inset-x-0 top-0 h-3.5 bg-[var(--kt-well)]" />
              {w.bars.map(([x, y, bw, bh], i) => (
                <span key={i} className="absolute rounded-[2px] bg-[var(--kt-well)]" style={{ left: x, top: y, width: bw, height: bh }} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Piece>
  );
}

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
