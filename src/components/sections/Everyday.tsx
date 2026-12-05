"use client";

import {
  ArrowCounterclockwise16Regular,
  Checkmark16Regular,
  ClipboardTextLtr20Regular,
  Code16Regular,
  Color16Regular,
  Copy16Regular,
  DesktopPulse20Regular,
  PanelTopExpand20Regular,
  Link16Regular,
  Pause16Filled,
  Pin16Filled,
  Pin16Regular,
  Play16Filled,
  SlideSettings20Regular,
  TextT16Regular,
  Timer20Regular,
  WeatherMoon20Regular,
} from "@fluentui/react-icons";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Ring, usePomodoro } from "@/components/hero/widgets";
import { Switch } from "@/components/motion";
import { IslandMomentsTile } from "@/components/sections/everyday/IslandMoments";
import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { Panel } from "@/components/sections/control/Panel";
import { dispatchCC, useCCState } from "@/components/sections/control/store";
import { wallpaperCss } from "@/lib/scenes";
import { sectionInk, sectionScene } from "@/lib/sectionWalls";
import { useNow, useScene } from "@/lib/state";
import { pomodoro } from "@/lib/widgetState";
import { wallLift } from "@/lib/wallLuma";

/**
 * "Useful every day" (round 10): the everyday tools as compact tiles that
 * need no full desk. Every tile works on its own: the Island plays its
 * moments, the Control Center panel is the real one (shared with the hero
 * dock's quick settings), the focus timer is the dock's timer, clipboard
 * history keeps what you copy on this page, and keep awake keeps its time.
 *
 * Grid, from lg up: three columns.
 *   Island (2 cols)           | Control Center (rows 1 and 2)
 *   Focus timer | Clipboard   |
 *   (rows 2, 3) | (rows 2, 3) | Keep awake
 */
export function EverydaySection() {
  return (
    <section id="everyday" className={SECTION}>
      <SectionHeader title="Useful every day." sub="The small tools you reach for all day, one click from the dock. Every tile here works, so try them." />
      {/* Phones: two columns, the timer and keep awake side by side. md: two columns. lg: three (see above). */}
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">
        <Tile icon={PanelTopExpand20Regular} title="Island moments" line="The Island changes shape for what's happening now." className="col-span-2 lg:col-span-2">
          <IslandMomentsTile />
        </Tile>
        <ControlCenterTile className="col-span-2 md:col-span-1 lg:col-start-3 lg:row-span-2 lg:row-start-1" />
        <FocusTimerTile className="col-span-1 lg:col-start-1 lg:row-span-2 lg:row-start-2" />
        <KeepAwakeTile className="col-span-1 lg:col-start-3 lg:row-start-3" />
        <ClipboardTile className="col-span-2 md:col-span-1 lg:col-start-2 lg:row-span-2 lg:row-start-2" />
      </div>
    </section>
  );
}

/* ---------- The tile shell ---------- */

function Tile({
  icon: Icon,
  title,
  line,
  narrow = false,
  className = "",
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  line: string;
  /** Half width on phones: the description line shows from sm up only. */
  narrow?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`bento-tile flex min-w-0 flex-col gap-3 rounded-[16px] p-3.5 sm:gap-4 md:p-5 ${className}`}>
      <div className="flex items-start gap-3">
        <span className="bento-icon grid h-9 w-9 shrink-0 place-items-center rounded-[8px]" aria-hidden>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 self-center">
          <h3 className="font-display text-[18px] font-medium leading-[22px] tracking-[-0.01em] text-[var(--page-ink)] md:text-[19px] md:leading-[24px]">{title}</h3>
          <p className={`mt-0.5 text-[14px] leading-[20px] text-[var(--page-ink-2)] ${narrow ? "max-sm:hidden" : ""}`}>{line}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

/* ---------- Control Center: the real panel ---------- */

function ControlCenterTile({ className = "" }: { className?: string }) {
  const { scene, ink, style } = useScene();
  const s = useCCState();
  const first = useRef<HTMLButtonElement>(null);
  const wall = sectionScene(scene, "control");
  return (
    <Tile icon={SlideSettings20Regular} title="Control Center" line="Wi-Fi, sound, brightness and Night light, one click from the dock." className={className}>
      <div
        data-wall-ink={sectionInk(scene, "control", ink)}
        className="sec-wall relative flex flex-1 items-center justify-center overflow-hidden rounded-[12px] p-2.5 sm:p-5"
        style={{ background: wallpaperCss(wall), ...wallLift(wall.id) }}
      >
        <div role="group" aria-label="Control Center" className={`demo-glass dg-panel ${style === "solid" ? "is-solid" : "is-frost"} relative w-full max-w-[344px] max-sm:[zoom:0.86]`} style={{ borderRadius: 16 }}>
          <Panel s={s} dispatch={dispatchCC} firstRef={first} />
        </div>
      </div>
    </Tile>
  );
}

/* ---------- Focus timer: the dock's own timer ---------- */

function FocusTimerTile({ className = "" }: { className?: string }) {
  const p = usePomodoro();
  const state = p.running ? `Session ${p.session}` : p.left === 25 * 60 ? "Ready" : "Paused";
  return (
    <Tile icon={Timer20Regular} title="Focus timer" line="25 minutes of focus, with notifications held until it's done." narrow className={className}>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 sm:gap-4">
        <div className="relative grid h-[116px] w-[116px] place-items-center sm:h-[152px] sm:w-[152px]">
          <span className="absolute inset-0 grid place-items-center [&>svg]:h-full [&>svg]:w-full" aria-hidden>
            <Ring progress={p.progress} size={152} stroke={9} />
          </span>
          <div className="relative text-center">
            <p className="font-display text-[28px] font-medium leading-none tracking-[-0.02em] tabular-nums text-[var(--page-ink)] sm:text-[36px]" role="timer" aria-live="off">
              {p.label}
            </p>
            <p className="mt-1 text-[12.5px] text-[var(--page-ink-2)]">{state}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => pomodoro.toggle()} className="btn-primary inline-flex h-9 items-center gap-1.5 rounded-[12px] px-3.5 text-[14px] font-semibold sm:h-10 sm:px-4">
            {p.running ? <Pause16Filled aria-hidden /> : <Play16Filled aria-hidden />}
            {p.running ? "Pause" : "Start"}
          </button>
          <button type="button" onClick={() => pomodoro.reset()} aria-label="Reset the timer" title="Reset" className="btn-page-ghost grid h-9 w-9 place-items-center rounded-[12px] sm:h-10 sm:w-10">
            <ArrowCounterclockwise16Regular aria-hidden />
          </button>
        </div>
      </div>
    </Tile>
  );
}

/* ---------- Clipboard history ---------- */

type Clip = { id: number; text: string; kind: "text" | "link" | "colour" | "code"; pinned: boolean };

const SEED: Clip[] = [
  { id: 1, text: "Launch checklist: icons, copy, pricing page", kind: "text", pinned: true },
  { id: 2, text: "#3E7D6E", kind: "colour", pinned: false },
  { id: 3, text: "figma.com/file/brand-colours", kind: "link", pinned: false },
  { id: 4, text: "git switch -c round-10", kind: "code", pinned: false },
  { id: 5, text: "Order 4471 ships on Thursday", kind: "text", pinned: false },
];

const KIND_ICON: Record<Clip["kind"], ComponentType<{ className?: string; style?: React.CSSProperties }>> = { text: TextT16Regular, link: Link16Regular, colour: Color16Regular, code: Code16Regular };

function kindOf(t: string): Clip["kind"] {
  if (/^#[0-9a-f]{3,8}$/i.test(t)) return "colour";
  if (/^(https?:\/\/|www\.)|\.[a-z]{2,}\//i.test(t)) return "link";
  return "text";
}

function ClipboardTile({ className = "" }: { className?: string }) {
  const [clips, setClips] = useState(SEED);
  const [copied, setCopied] = useState<number | null>(null);
  const nextId = useRef(100);

  // Anything copied on this page lands at the top, as it would in the app.
  useEffect(() => {
    const onCopy = () => {
      const t = window.getSelection()?.toString().trim().replace(/\s+/g, " ");
      if (!t) return;
      const text = t.length > 80 ? `${t.slice(0, 79)}…` : t;
      setClips((c) => [{ id: nextId.current++, text, kind: kindOf(text), pinned: false }, ...c.filter((x) => x.text !== text)].slice(0, 8));
    };
    document.addEventListener("copy", onCopy);
    return () => document.removeEventListener("copy", onCopy);
  }, []);

  useEffect(() => {
    if (copied === null) return;
    const t = window.setTimeout(() => setCopied(null), 1400);
    return () => window.clearTimeout(t);
  }, [copied]);

  const copy = (c: Clip) => {
    void navigator.clipboard?.writeText(c.text).catch(() => {});
    setCopied(c.id);
  };
  const pin = (id: number) => setClips((cs) => cs.map((x) => (x.id === id ? { ...x, pinned: !x.pinned } : x)));
  const shown = [...clips.filter((c) => c.pinned), ...clips.filter((c) => !c.pinned)].slice(0, 6);

  return (
    <Tile icon={ClipboardTextLtr20Regular} title="Clipboard history" line="What you copied today, pinned first. Copy text on this page and it shows up here." className={className}>
      <ul className="flex flex-1 flex-col gap-1 max-sm:[&>li:nth-child(n+5)]:hidden">
        <AnimatePresence initial={false}>
          {shown.map((c) => {
            const Icon = KIND_ICON[c.kind];
            return (
              <motion.li key={c.id} layout="position" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="clip-row group relative flex items-center gap-2 rounded-[10px] pr-1">
                <button type="button" onClick={() => copy(c)} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[10px] px-2.5 py-[7px] text-left" aria-label={`Copy ${c.text}`}>
                  {c.kind === "colour" ? (
                    <span className="h-4 w-4 shrink-0 rounded-[4px] ring-1 ring-[color-mix(in_srgb,var(--page-ink)_14%,transparent)]" style={{ background: c.text }} aria-hidden />
                  ) : (
                    <Icon className="shrink-0 text-[var(--page-ink-2)]" style={{ width: 16, height: 16 }} aria-hidden />
                  )}
                  <span className={`min-w-0 flex-1 truncate text-[14px] text-[var(--page-ink)] ${c.kind === "code" ? "font-mono text-[13px]" : ""}`}>{c.text}</span>
                  <span className="shrink-0 text-[12.5px] font-medium text-[var(--page-ink-2)]">
                    {copied === c.id ? (
                      <span className="flex items-center gap-1 text-[var(--accent)]">
                        <Checkmark16Regular aria-hidden /> Copied
                      </span>
                    ) : (
                      <Copy16Regular className="opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                    )}
                  </span>
                </button>
                <button type="button" onClick={() => pin(c.id)} aria-pressed={c.pinned} aria-label={c.pinned ? `Unpin ${c.text}` : `Pin ${c.text}`} title={c.pinned ? "Unpin" : "Pin"} className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] text-[var(--page-ink-2)] hover:text-[var(--page-ink)]">
                  {c.pinned ? <Pin16Filled className="text-[var(--accent)]" aria-hidden /> : <Pin16Regular aria-hidden />}
                </button>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </Tile>
  );
}

/* ---------- Keep awake ---------- */

const SPANS: { id: string; label: string; min: number | null }[] = [
  { id: "30", label: "30 min", min: 30 },
  { id: "60", label: "1 h", min: 60 },
  { id: "120", label: "2 h", min: 120 },
  { id: "off", label: "Until off", min: null },
];

/**
 * Off, nothing is selected and the durations are dimmed; picking one turns it
 * on for that long. The switch turns it on with the last duration used (1 h at
 * first). The state line is worked out from the same state, so it always matches.
 */
function KeepAwakeTile({ className = "" }: { className?: string }) {
  const [span, setSpan] = useState<string | null>(null);
  const [last, setLast] = useState("60");
  const [from, setFrom] = useState(0);
  const now = useNow();
  const on = span !== null;
  const pick = SPANS.find((x) => x.id === span);
  const until = on && pick?.min != null ? new Date(from + pick.min * 60000) : null;
  const fmt = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const turnOn = (id: string) => {
    setSpan(id);
    setLast(id);
    setFrom(Date.now());
  };
  const line = !on ? "Sleeps as usual" : until ? (now ? `Awake until ${fmt(until)}` : "Awake") : "Awake until you turn it off";
  return (
    <Tile icon={on ? DesktopPulse20Regular : WeatherMoon20Regular} title="Keep awake" line="Your PC stays awake for a download or a long render, then sleeps as usual." narrow className={className}>
      <div className="flex flex-1 flex-col justify-end gap-2.5">
        <div className="flex items-center justify-between gap-2 rounded-[12px] bg-[color-mix(in_srgb,var(--page-ink)_5%,transparent)] px-3 py-2.5">
          <span className="min-w-0 text-[14px] font-semibold leading-[18px] text-[var(--page-ink)]" aria-live="polite" data-awake-line>
            {line}
          </span>
          <Switch checked={on} onChange={(v) => (v ? turnOn(last) : setSpan(null))} label="Keep awake" />
        </div>
        <div role="radiogroup" aria-label="Keep awake for" className={`page-seg grid grid-cols-2 gap-1 rounded-[12px] p-1 transition-opacity sm:grid-cols-4 ${on ? "" : "is-dim"}`}>
          {SPANS.map((x) => (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={span === x.id}
              onClick={() => turnOn(x.id)}
              className={`page-seg-btn h-8 rounded-[9px] px-1 text-[12.5px] font-semibold ${span === x.id ? "is-on" : ""}`}
            >
              {x.label}
            </button>
          ))}
        </div>
      </div>
    </Tile>
  );
}
