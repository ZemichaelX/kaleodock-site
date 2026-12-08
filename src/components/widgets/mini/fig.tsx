"use client";

/**
 * Widget faces drawn from the Figma Widgets page (2026-12-07): the Builders
 * set and the widgets added on 7 Dec. Each face follows the layout rules in
 * docs/claude/widget-layout-rules.md: a header pinned top (16px icon or logo,
 * a 12px label, at most one chip on the right), a footer pinned bottom
 * (caption, chip or control), and the body between them. S shows one fact,
 * M adds context, L adds layers.
 *
 * Sample numbers only. Builder sample data uses the made-up project Fieldnote
 * (fieldnote-site, fieldnote-api, fieldnote-docs, fieldnote.app, Fieldnote
 * team); the sample moment is Sat 5 Dec 2026, 21:27, New York.
 */

import {
  type FluentIcon,
  ArrowDownload16Regular,
  ArrowUp12Regular,
  Board16Regular,
  Camera16Regular,
  DataBarVertical16Regular,
  Emoji16Regular,
  Flash16Regular,
  HardDrive20Regular,
  ImageMultiple16Regular,
  LocalLanguage16Regular,
  Mail16Regular,
  Mic16Regular,
  MicOff16Regular,
  PhoneLaptop20Regular,
  QrCode20Regular,
  Wifi120Regular,
} from "@fluentui/react-icons";
import type { CSSProperties, ReactNode } from "react";
import type { Brand } from "@/lib/widgetCatalog";
import { wave, type Z } from "./parts";

/* ---------- Tones ---------- */

/** Status colours (state/up, warn, down): deep on light glass, bright on dark (--wq-ok and friends in globals.css). */
export const UP = "var(--wq-ok, #0F6340)";
export const WARNC = "var(--wq-warn, #6A4208)";
export const DOWN = "var(--wq-bad, #9A2B18)";
export const NEUTRAL = "rgb(var(--ink-rgb) / 0.55)";
export const ACCENT = "var(--accent)";
export const TRACK = "rgb(var(--ink-rgb) / 0.12)";

export const INK = "text-[var(--ink)]";
export const INK2 = "text-[var(--ink-2)]";

/* ---------- Pieces ---------- */

export type ChipTone = "neutral" | "up" | "warn" | "down" | "accent";
const CHIP_DOT: Record<ChipTone, string> = { neutral: NEUTRAL, up: UP, warn: WARNC, down: DOWN, accent: ACCENT };

/** The widget chip: a 22px glass pill with a hairline rim, a 6px status dot or a 12px icon, and a label. Never bare text. */
export function Pill({ v, tone = "neutral", icon, arrow }: { v: string; tone?: ChipTone; icon?: ReactNode; arrow?: boolean }) {
  return (
    <span className="fg-chip t-label" data-tone={tone}>
      {arrow ? <ArrowUp12Regular aria-hidden /> : icon ?? <span className="fg-chip-dot" style={{ background: CHIP_DOT[tone] }} aria-hidden />}
      {v}
    </span>
  );
}

/** A display number with an optional unit riding its baseline 4px after it. */
export function Big({ v, unit, size = "xl", tone }: { v: ReactNode; unit?: string; size?: "xl" | "l" | "m" | "s"; tone?: string }) {
  return (
    <span className="flex min-w-0 items-end gap-1">
      <span className={`fd-${size} ${INK} whitespace-nowrap`} style={tone ? { color: tone } : undefined}>
        {v}
      </span>
      {unit && <span className={`t-label ${INK2} whitespace-nowrap`}>{unit}</span>}
    </span>
  );
}

/** A number with a label under it (4px). */
export function Stat({ v, unit, sub, size = "xl" }: { v: ReactNode; unit?: string; sub?: ReactNode; size?: "xl" | "l" | "m" | "s" }) {
  return (
    <span className="flex min-w-0 flex-col gap-1">
      <Big v={v} unit={unit} size={size} />
      {sub && <span className={`t-label ${INK2} truncate`}>{sub}</span>}
    </span>
  );
}

export function Cap({ children }: { children: ReactNode }) {
  return <span className={`t-caption ${INK2} truncate`}>{children}</span>;
}

/** A thin bar for a share. */
export function Meter({ p, tone = ACCENT, h = 6 }: { p: number; tone?: string; h?: number }) {
  return (
    <span className="relative block w-full shrink-0 overflow-hidden rounded-full" style={{ height: h, background: TRACK }}>
      <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.round(Math.max(0, Math.min(1, p)) * 100)}%`, background: tone }} />
    </span>
  );
}

/** A column: top block, then the rest pushed to the bottom (the footer zone). */
export function Col({ top, foot, gap }: { top: ReactNode; foot?: ReactNode; gap?: number }) {
  return (
    <span className="flex h-full w-full min-w-0 flex-col justify-between" style={gap ? { gap } : undefined}>
      {top}
      {foot}
    </span>
  );
}

/** Ten dots, n filled (Codex's weekly limit). */
export function Dots({ n, of = 10 }: { n: number; of?: number }) {
  return (
    <span className="flex items-center gap-1.5">
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className="block h-2.5 w-2.5 rounded-full" style={{ background: i < n ? ACCENT : TRACK }} />
      ))}
    </span>
  );
}

/** Rounded bars from a seed; one highlighted (CI runs, revenue by day). */
export function Pills({ seed, n, h, hi, tones, labels }: { seed: number; n: number; h: number; hi?: number; tones?: (i: number) => string; labels?: string[] }) {
  const v = wave(seed, n);
  return (
    <span className="flex w-full flex-col gap-1.5">
      <span className="flex w-full items-end gap-1.5" style={{ height: h }}>
        {v.map((y, i) => (
          <span key={i} className="min-w-0 flex-1 rounded-[4px]" style={{ height: `${Math.round(Math.max(0.3, y) * 100)}%`, background: tones ? tones(i) : i === (hi ?? n - 1) ? ACCENT : "rgb(var(--ink-rgb) / 0.16)" }} />
        ))}
      </span>
      {labels && (
        <span className="flex w-full gap-1.5">
          {labels.map((l, i) => (
            <span key={i} className={`t-caption ${INK2} min-w-0 flex-1 text-center`}>
              {l}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

/** A list row: a status dot, a title with a caption under it, a value on the right. */
export function Item({ c, t, sub, r, mono, rChip }: { c?: string; t: string; sub?: string; r?: ReactNode; mono?: boolean; rChip?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      {c && <span className="block h-2 w-2 shrink-0 rounded-full" style={{ background: c }} aria-hidden />}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`${mono ? "t-code-m" : "t-title"} ${INK} truncate`}>{t}</span>
        {sub && <span className={`t-caption ${INK2} truncate`}>{sub}</span>}
      </span>
      {r && <span className={`${rChip ? "" : `t-label ${INK2} tabular-nums`} shrink-0`}>{r}</span>}
    </span>
  );
}

export function List({ children, gap = 10, spread }: { children: ReactNode; gap?: number; spread?: boolean }) {
  return (
    <span className={`flex w-full min-w-0 flex-col ${spread ? "h-full justify-between" : ""}`} style={spread ? undefined : { gap }}>
      {children}
    </span>
  );
}

/** A small status word with its dot, right-aligned in a row. */
export function State({ v, c }: { v: string; c: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 t-caption ${INK2}`}>
      <span className="block h-1.5 w-1.5 rounded-full" style={{ background: c }} aria-hidden />
      {v}
    </span>
  );
}

/* ---------- The table ---------- */
export type Fig = {
  /** Header label, when it isn't the widget's name (Figma uses the source or repo). */
  head?: string | ((z: Z) => string);
  /** Header icon override: a logo or a Fluent glyph. */
  icon?: Brand | FluentIcon;
  /** The header's chip, at most one, on the right. */
  chip?: (z: Z) => ReactNode;
  /** On a coming-soon card the Soon chip takes the header's chip slot; true keeps this face's own chip beside it (M and L). */
  keepChip?: boolean;
  /** A header icon for one size (a coin's logo on S), over `icon`. */
  iconAt?: (z: Z) => Brand | FluentIcon | undefined;
  /** The sizes this face draws; the other sizes use the catalogue preview (spec.tsx). All three when absent. */
  only?: Z[];
  /** The body under the header. */
  body: (z: Z) => ReactNode;
};

/** "+N more" and "Then ..." footers under a list's two rows (Figma round 15: lists show two rows, then this line). */
export function More({ children }: { children: ReactNode }) {
  return <span className={`t-label ${INK2} block truncate`}>{children}</span>;
}

export const FIG: Record<string, Fig> = {

  /* ---------- Added 7 Dec outside Builders (all coming soon) ---------- */

  "Photo frame": {
    icon: ImageMultiple16Regular,
    body: (z) => (
      <span className="flex h-full w-full flex-col gap-2">
        <span className="fg-photo min-h-0 flex-1 rounded-[12px]" aria-hidden />
        <span className="flex justify-between">
          <Cap>Weekends, 12 of 48</Cap>
          {z !== "s" && <Cap>Next in 30 s</Cap>}
        </span>
      </span>
    ),
  },
  Downloads: {
    icon: ArrowDownload16Regular,
    body: (z) => {
      const file = (
        <span className="flex flex-col gap-1.5">
          <span className="flex justify-between gap-2">
            <span className={`t-title ${INK} truncate`}>{z === "s" ? "photos.zip" : "studio-photos.zip"}</span>
            <span className={`t-label ${INK2} tabular-nums`}>64%</span>
          </span>
          <Meter p={0.64} />
          <Cap>118 of 186 MB, about 16 s left</Cap>
        </span>
      );
      if (z === "s") return <Col top={<span className="pt-2"><Big v="64%" size="l" /></span>} foot={file} />;
      return (
        <Col
          top={file}
          foot={
            z === "m" ? (
              <Cap>3 finished today, 18.8 MB</Cap>
            ) : (
              <List gap={10}>
                <Item c={UP} t="invoice-1182.pdf" r="210 KB" />
                <Item c={UP} t="font-pack.zip" r="18.4 MB" />
                <Item c={UP} t="setup-notes.txt" r="4 KB" />
              </List>
            )
          }
        />
      );
    },
  },
  Emoji: {
    icon: Emoji16Regular,
    chip: (z) => (z === "s" ? null : <Pill v="Win + ." />),
    body: (z) => {
      const set = ["👍", "🙌", "😂", "❤️", "✅", "🔥", "👀", "📌", "🎉", "🙏", "☕", "✨"];
      const grid = (n: number) => (
        <span className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${z === "s" ? 4 : 8}, minmax(0,1fr))` }}>
          {set.slice(0, n).map((e) => (
            <span key={e} className="fg-emoji" aria-hidden>
              {e}
            </span>
          ))}
        </span>
      );
      if (z === "s") return <Col top={<span />} foot={grid(8)} />;
      return (
        <Col
          top={<span className={`fg-search t-label ${INK2}`}>Search emoji and symbols</span>}
          foot={
            <span className="flex flex-col gap-3">
              {grid(8)}
              {z === "l" && (
                <>
                  <Cap>Symbols</Cap>
                  <span className={`t-title ${INK} tracking-[0.3em]`}>→ ← ↑ ↓ € £ ¥ ° ± ×</span>
                </>
              )}
            </span>
          }
        />
      );
    },
  },
  "QR code": {
    icon: QrCode20Regular,
    body: (z) => {
      const code = (d: number) => <QrGlyph d={d} />;
      if (z === "s") return <span className="flex h-full w-full items-center justify-center">{code(96)}</span>;
      return (
        <span className="flex h-full w-full items-center gap-4">
          {code(z === "m" ? 100 : 160)}
          <span className="flex min-w-0 flex-1 flex-col gap-2">
            <Cap>Wi-Fi</Cap>
            <Big v="Studio 5G" size="s" />
            <span className={`t-label ${INK2}`}>Scan to join this Wi-Fi</span>
            <span className="fg-seg t-label">
              <span>Link</span>
              <span data-on>Wi-Fi</span>
              {z === "l" && <span>Text</span>}
            </span>
          </span>
        </span>
      );
    },
  },
  "Top apps": {
    icon: DataBarVertical16Regular,
    chip: (z) => (z === "s" ? null : <span className="fg-seg t-caption"><span data-on>CPU</span><span>Memory</span></span>),
    body: (z) => {
      const apps: [string, number][] = [
        ["Chrome", 0.09],
        ["OBS Studio", 0.06],
        ["VS Code", 0.04],
        ["Spotify", 0.02],
      ];
      if (z === "s") return <Col top={<span className="pt-3"><Stat v="9%" sub="Chrome, top app" /></span>} foot={<Cap>CPU, right now</Cap>} />;
      return (
        <span className="grid w-full content-between items-center gap-x-3" style={{ gridTemplateColumns: "minmax(0,1fr) 120px 32px", rowGap: z === "m" ? 8 : 16 }}>
          {apps.slice(0, z === "m" ? 3 : 4).map(([a, p]) => (
            <span key={a} className="contents">
              <span className={`t-label ${INK} truncate`}>{a}</span>
              <Meter p={p * 8} h={4} />
              <span className={`t-label ${INK2} text-right tabular-nums`}>{Math.round(p * 100)}%</span>
            </span>
          ))}
        </span>
      );
    },
  },
  "Quick settings": {
    icon: Wifi120Regular,
    body: (z) => {
      const tiles: [string, boolean][] = [
        ["Wi-Fi", true],
        ["Bluetooth", true],
        ["Night light", true],
        ["Airplane", false],
        ["Hotspot", false],
        ["Focus", false],
      ];
      return (
        <span className="grid h-full w-full gap-1.5" style={{ gridTemplateColumns: `repeat(${z === "s" ? 2 : 3}, minmax(0,1fr))` }}>
          {tiles.slice(0, z === "s" ? 4 : 6).map(([t, on]) => (
            <span key={t} className="fg-tile t-caption" data-on={on || undefined}>
              {t}
            </span>
          ))}
        </span>
      );
    },
  },
  Microphone: {
    icon: Mic16Regular,
    body: (z) => {
      const top = (
        <span className="flex items-center gap-3 pt-3">
          <span className="fg-mic" aria-hidden>
            <MicOff16Regular />
          </span>
          <Big v="Muted" size="m" />
        </span>
      );
      const foot = <Cap>No app can hear you</Cap>;
      if (z === "s") return <Col top={top} foot={foot} />;
      return (
        <Col
          top={top}
          foot={
            <span className="flex flex-col gap-2">
              <Cap>Shure MV7, Ctrl + Shift + M to unmute</Cap>
              {z === "l" && (
                <List gap={8}>
                  <Item c={NEUTRAL} t="Discord" r="has the mic" />
                  <Item c={NEUTRAL} t="OBS Studio" r="has the mic" />
                </List>
              )}
            </span>
          }
        />
      );
    },
  },
  "Device batteries": {
    head: (z) => (z === "s" ? "Batteries" : "Device batteries"),
    icon: PhoneLaptop20Regular,
    chip: (z) => (z === "s" ? null : <Pill v="4 devices" />),
    body: (z) => {
      const d: [string, number][] = [
        ["Laptop", 0.82],
        ["Buds", 0.66],
        ["Keyboard", 0.8],
        ["Controller", 0.72],
        ["Mouse", 0.14],
      ];
      const n = z === "s" ? 3 : z === "m" ? 4 : 5;
      return (
        <span className={`grid w-full items-end ${z === "l" ? "h-full content-center" : ""}`} style={{ gridTemplateColumns: `repeat(${Math.min(n, 4)}, minmax(0,1fr))`, rowGap: 16 }}>
          {d.slice(0, n).map(([l, p]) => (
            <span key={l} className="flex flex-col items-center gap-1">
              <Ring p={p} d={z === "s" ? 38 : 44} v="" tone={p < 0.2 ? DOWN : ACCENT} />
              <span className={`t-caption ${INK} tabular-nums`}>{Math.round(p * 100)}%</span>
              <Cap>{l}</Cap>
            </span>
          ))}
        </span>
      );
    },
  },
  "Disk activity": {
    head: (z) => (z === "s" ? "Disk" : "Disk activity"),
    icon: HardDrive20Regular,
    body: (z) => {
      const top = <span className="pt-3"><Big v="84" unit="MB/s" /></span>;
      const foot = <Cap>Read 62, write 22</Cap>;
      if (z === "s") return <Col top={top} foot={foot} />;
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={top} foot={foot} />
          <span className="flex flex-col justify-end gap-1.5">
            <Pills seed={61} n={14} h={z === "m" ? 70 : 100} />
            <Cap>C:, last minute</Cap>
          </span>
        </span>
      );
    },
  },
  "Power mode": {
    icon: Flash16Regular,
    body: (z) => {
      const top = <span className="pt-2"><Big v="Balanced" size={z === "s" ? "m" : "l"} /></span>;
      const foot = (
        <span className="flex flex-col gap-1.5">
          <Meter p={0.5} />
          <Cap>On battery, 4h 10m left</Cap>
        </span>
      );
      if (z === "s") return <Col top={top} foot={foot} />;
      return (
        <Col
          top={top}
          foot={
            <span className="flex flex-col gap-3">
              <span className="fg-seg t-label">
                <span>Battery saver</span>
                <span data-on>Balanced</span>
                <span>Best</span>
              </span>
              <Cap>On battery, 4h 10m left</Cap>
            </span>
          }
        />
      );
    },
  },
  "Keyboard layout": {
    head: (z) => (z === "s" ? "Keyboard" : "Keyboard layout"),
    icon: LocalLanguage16Regular,
    body: (z) => {
      const top = <span className="pt-3"><Big v="ENG" unit="US" /></span>;
      const foot = <Cap>Win + Space to switch</Cap>;
      if (z === "s") return <Col top={top} foot={foot} />;
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={top} foot={foot} />
          <List spread={z === "m"} gap={12}>
            <Item c={ACCENT} t="English (US)" r="ENG" />
            <Item c={NEUTRAL} t="Deutsch" r="DEU" />
            <Item c={NEUTRAL} t="Español" r="ESP" />
            {z === "l" && <Item c={NEUTRAL} t="Caps lock" r="Off" />}
          </List>
        </span>
      );
    },
  },
  "Camera and mic": {
    icon: Camera16Regular,
    body: (z) => {
      const top = (
        <span className="flex flex-col gap-1 pt-3">
          <State v="Camera off" c={NEUTRAL} />
          <State v="Mic open" c={WARNC} />
        </span>
      );
      const foot = <Cap>Used by Discord and OBS</Cap>;
      if (z === "s") return <Col top={top} foot={foot} />;
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={top} foot={foot} />
          <List spread={z === "m"} gap={12}>
            <Item c={WARNC} t="Discord" r="Mic" />
            <Item c={WARNC} t="OBS Studio" r="Mic" />
            <Item c={NEUTRAL} t="Teams" r="21:02" />
          </List>
        </span>
      );
    },
  },
  "Unread mail": {
    icon: Mail16Regular,
    chip: (z) => (z === "s" ? null : <Pill v="12 in 2 inboxes" tone="accent" />),
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Big v="12" unit="unread" /></span>} foot={<Cap>2 inboxes</Cap>} />;
      return (
        <List spread gap={12}>
          <Item c={ACCENT} t="Lena Fischer" sub="November invoice" r="21:23" />
          <Item c={ACCENT} t="Daniel Okoye" sub="Photos from Saturday" r="20:58" />
          {z === "l" && <Item c={ACCENT} t="Sami Haddad" sub="Lunch on Tuesday?" r="18:04" />}
          {z === "l" && <Item c={NEUTRAL} t="Fieldnote team" sub="Weekly notes" r="Fri" />}
          <Cap>10 more, 4 of them in Work</Cap>
        </List>
      );
    },
  },
  "Window layouts": {
    icon: Board16Regular,
    chip: (z) => (z === "s" ? null : <Pill v="Win + Z" />),
    body: (z) => {
      const layouts: [string, number[][]][] = [
        ["Halves", [[1, 1]]],
        ["Main and side", [[2, 1]]],
        ["Thirds", [[1, 1, 1]]],
        ["Four corners", [[1, 1], [1, 1]]],
      ];
      return (
        <Col
          top={
            <span className="grid gap-2" style={{ gridTemplateColumns: `repeat(${z === "s" ? 2 : 4}, minmax(0,1fr))` }}>
              {layouts.map(([n, rows], i) => (
                <span key={n} className="flex flex-col gap-1">
                  <span className="fg-layout" data-on={i === 1 || undefined} aria-hidden>
                    {rows.map((r, j) => (
                      <span key={j} className="flex flex-1 gap-[3px]">
                        {r.map((f, k) => (
                          <span key={k} className="fg-layout-cell" style={{ flex: f }} />
                        ))}
                      </span>
                    ))}
                  </span>
                  {z !== "s" && <Cap>{n}</Cap>}
                </span>
              ))}
            </span>
          }
          foot={z === "s" ? undefined : <Cap>Last used: Main and side, Notion and Chrome</Cap>}
        />
      );
    },
  },
};

/* ---------- Small glyphs ---------- */

/** A made-up QR-style code (sample, not scannable data). */
function QrGlyph({ d }: { d: number }) {
  const n = 21;
  const on = (x: number, y: number) => {
    const finder = (cx: number, cy: number) => x >= cx && x < cx + 7 && y >= cy && y < cy + 7 && (x === cx || x === cx + 6 || y === cy || y === cy + 6 || (x >= cx + 2 && x <= cx + 4 && y >= cy + 2 && y <= cy + 4));
    if (finder(0, 0) || finder(14, 0) || finder(0, 14)) return true;
    if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) return false;
    return (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 > 0.1 === ((x * 7 + y * 3) % 5 < 2);
  };
  const cells: ReactNode[] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (on(x, y)) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" />);
  return (
    <span className="fg-qr shrink-0" style={{ width: d, height: d } as CSSProperties} aria-hidden>
      <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} width={d - 12} height={d - 12} shapeRendering="crispEdges">
        <g fill="#16181B">{cells}</g>
      </svg>
    </span>
  );
}

/** A progress ring (Linear cycle, device batteries). */
function Ring({ p, d, v, sub, tone = ACCENT }: { p: number; d: number; v: string; sub?: string; tone?: string }) {
  const stroke = d >= 90 ? 10 : 4;
  const r = (d - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: d, height: d }}>
      <svg width={d} height={d} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke={TRACK} strokeWidth={stroke} />
        <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke={tone} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} />
      </svg>
      {v && (
        <span className="relative flex flex-col items-center">
          <span className={`fd-m ${INK}`}>{v}</span>
          {sub && <span className={`t-caption ${INK2}`}>{sub}</span>}
        </span>
      )}
    </span>
  );
}
