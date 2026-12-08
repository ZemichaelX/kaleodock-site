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
  Code16Regular,
  DataBarVertical16Regular,
  Emoji16Regular,
  Flash16Regular,
  Globe16Regular,
  HardDrive20Regular,
  Hourglass16Regular,
  ImageMultiple16Regular,
  Link16Regular,
  LocalLanguage16Regular,
  Mail16Regular,
  Mic16Regular,
  MicOff16Regular,
  Money16Regular,
  PhoneLaptop20Regular,
  QrCode20Regular,
  Sparkle16Regular,
  Trophy16Regular,
  Video16Regular,
  Water16Regular,
  Wifi120Regular,
} from "@fluentui/react-icons";
import type { CSSProperties, ReactNode } from "react";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import type { Brand } from "@/lib/widgetCatalog";
import { wave, type Z } from "./parts";

/* ---------- Tones ---------- */

/** Status colours (state/up, warn, down): deep on light glass, bright on dark (--wq-ok and friends in globals.css). */
export const UP = "var(--wq-ok, #0F6340)";
export const WARNC = "var(--wq-warn, #6A4208)";
export const DOWN = "var(--wq-bad, #9A2B18)";
export const NEUTRAL = "rgb(var(--ink-rgb) / 0.55)";
export const ACCENT = "var(--accent)";
const CLAUDE = "#D97757";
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

/** Limit rows: label, bar, value (DeepSeek, Copilot, Antigravity, Devin, Mistral). */
function Limits({ rows, z, fill, loose }: { rows: [string, number | null, string][]; z: Z; fill?: boolean; loose?: boolean }) {
  return (
    <span className={`grid w-full items-center ${z === "s" ? "gap-x-2" : "gap-x-3"} ${fill ? "h-full content-between" : ""}`} style={{ gridTemplateColumns: z === "s" ? "minmax(0,1fr) auto" : "minmax(0,112px) minmax(24px,1fr) auto", rowGap: fill ? 0 : loose ? 22 : 10 }}>
      {rows.map(([l, p, v]) => (
        <Row3 key={l} l={l} p={p} v={v} z={z} />
      ))}
    </span>
  );
}
function Row3({ l, p, v, z }: { l: string; p: number | null; v: string; z: Z }) {
  if (z === "s")
    return (
      <>
        <span className={`t-label ${INK} truncate`}>{l}</span>
        <span className={`t-label ${INK2} text-right tabular-nums`}>{v}</span>
      </>
    );
  return (
    <>
      <span className={`t-label ${INK} truncate`}>{l}</span>
      <Meter p={p ?? 0} tone={p === null ? TRACK : ACCENT} />
      <span className={`t-label ${INK2} text-right tabular-nums`}>{v}</span>
    </>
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

/** A contribution graph in GitHub's greens (--gh-0 to --gh-4). */
function Contrib({ weeks, cell, gap }: { weeks: number; cell: number; gap: number }) {
  const lv = (w: number, d: number) => {
    const y = 0.5 + 0.3 * Math.sin(w * 1.3 + d * 0.7) + 0.25 * Math.sin(w * 0.4 + d * 2.1);
    if (w >= weeks - 4) return Math.max(1, Math.min(4, Math.round(y * 4)));
    return Math.max(0, Math.min(4, Math.round(y * 4.4 - 0.8)));
  };
  return (
    <span className="wq-gh grid shrink-0" style={{ gridTemplateColumns: `repeat(${weeks}, ${cell}px)`, gridTemplateRows: `repeat(7, ${cell}px)`, gridAutoFlow: "column", gap }}>
      {Array.from({ length: weeks * 7 }, (_, i) => (
        <span key={i} className="block rounded-[2px]" style={{ background: `var(--gh-${lv(Math.floor(i / 7), i % 7)})` }} />
      ))}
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

/** A copy-link button in a list row (Dev servers). */
function LinkBtn() {
  return (
    <span className="fg-roundbtn" aria-hidden>
      <Link16Regular />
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

const avatars = (list: string[]) => (
  <span className="flex items-center gap-1">
    {list.map((a) => (
      <span key={a} className={`fg-avatar t-caption ${INK2}`}>
        {a}
      </span>
    ))}
  </span>
);

export const FIG: Record<string, Fig> = {
  "Claude Code usage": {
    head: "Claude Code",
    body: (z) => {
      const limits = (
        <span className="flex w-full min-w-0 flex-col justify-between gap-5">
          {(
            [
              ["5-hour block", 0.62, "62%", "Resets 23:19"],
              ["This week", 0.38, "38%", "Resets Mon 09:00"],
            ] as const
          ).map(([l, p, v, r]) => (
            <span key={l} className="flex min-w-0 flex-col gap-1.5">
              <span className="flex justify-between gap-2">
                <span className={`t-title ${INK}`}>{l}</span>
                <span className={`t-title ${INK} tabular-nums`}>{v}</span>
              </span>
              <Meter p={p} tone={CLAUDE} />
              <span className={`t-caption ${INK2}`}>{r}</span>
            </span>
          ))}
        </span>
      );
      if (z === "s")
        return (
          <Col
            top={<span className="pt-3"><Stat v="1.4M" size="l" sub="tokens today" /></span>}
            foot={
              <span className="flex flex-col gap-1.5">
                <Meter p={0.62} tone={CLAUDE} />
                <Cap>5-hour block 62%, resets 23:19</Cap>
              </span>
            }
          />
        );
      if (z === "m")
        return (
          <span className="fg-m-split">
            <span className="flex flex-col justify-end">
              <Stat v="1.4M" sub="tokens today" />
            </span>
            <span className="-mt-6 flex">{limits}</span>
          </span>
        );
      return (
        <Col
          top={
            <span className="flex flex-col gap-5 pt-2">
              <Stat v="1.4M" sub="tokens today" />
              {limits}
            </span>
          }
          foot={
            <span className="flex flex-col gap-1.5">
              <Cap>Tokens, last 7 days</Cap>
              <Pills seed={13} n={7} h={44} tones={(i) => (i === 6 ? CLAUDE : "rgb(var(--ink-rgb) / 0.16)")} labels={["S", "M", "T", "W", "T", "F", "S"]} />
            </span>
          }
        />
      );
    },
  },
  "GitHub streak": {
    head: "Streak",
    body: (z) => {
      const best = <Pill v="Best 41 days" icon={<Trophy16Regular className="h-3 w-3" aria-hidden />} />;
      if (z === "s")
        return (
          <Col
            top={<span className="pt-2"><Stat v="23" sub="day streak" /></span>}
            foot={best}
          />
        );
      const months = ["Aug", "Sep", "Oct", "Nov", "Dec"];
      const graph = (weeks: number, cell: number) => (
        <span className="flex flex-col gap-1.5">
          <span className="flex justify-between px-1">
            {months.map((m) => (
              <span key={m} className={`t-caption ${INK2}`}>
                {m}
              </span>
            ))}
          </span>
          <Contrib weeks={weeks} cell={cell} gap={3} />
        </span>
      );
      if (z === "m")
        return (
          <span className="-mt-6 flex h-[calc(100%+24px)] w-full items-stretch gap-4">
            <span className="flex flex-col justify-between pt-6">
              <span className="pt-2"><Stat v="23" sub="day streak" /></span>
              {best}
            </span>
            <span className="ml-auto flex items-end">{graph(16, 9)}</span>
          </span>
        );
      return (
        <Col
          top={
            <span className="flex items-end justify-between gap-3 pt-2">
              <Stat v="23" sub="day streak" />
              {best}
            </span>
          }
          foot={
            <span className="flex flex-col gap-3">
              {graph(22, 10)}
              <span className="flex justify-between">
                <Cap>1,412 contributions this year</Cap>
                <Cap>fieldnote-site</Cap>
              </span>
            </span>
          }
        />
      );
    },
  },
  "Dev servers": {
    chip: () => <Pill v="4 running" tone="up" />,
    body: (z) => {
      const rows: [string, string][] = [
        [":3000", "next dev"],
        [":5173", "vite"],
        [":5432", "postgres"],
        [":6379", "redis"],
        [":8787", "fieldnote-api"],
      ];
      const row = ([p, n]: [string, string]) => (
        <span key={p} className="flex min-w-0 items-center gap-2.5">
          <span className="block h-2 w-2 shrink-0 rounded-full" style={{ background: UP }} aria-hidden />
          <span className={`t-code-l ${INK} shrink-0 font-medium`}>{p}</span>
          <span className={`t-label ${INK2} min-w-0 flex-1 truncate`}>{n}</span>
          {z !== "s" && <LinkBtn />}
        </span>
      );
      if (z === "s")
        return (
          <Col
            top={<span className="pt-2"><Stat v="4" sub="servers running" /></span>}
            foot={<span className={`t-code-m ${INK2} truncate`}>:3000 :5173 :5432</span>}
          />
        );
      return (
        <List spread={z === "m"} gap={14}>
          {rows.slice(0, z === "m" ? 3 : 5).map(row)}
          {z === "l" && (
            <span className="mt-auto flex items-center justify-between border-t border-[var(--ink-4)] pt-3">
              <Cap>1 stopped: :8080 storybook</Cap>
              <Cap>Click a port to open it</Cap>
            </span>
          )}
        </List>
      );
    },
  },
  "Vercel deploys": {
    head: "fieldnote-site",
    chip: (z) => (z === "s" ? null : <Pill v="1 building" tone="warn" />),
    body: (z) => {
      const rows: [string, string, string, string][] = [
        ["main", "Tighten result card gaps", "2m", UP],
        ["feat/saved-searches", "Add saved searches", "40s", WARNC],
        ["fix/mobile-nav", "Stop the nav menu clipping", "1h", UP],
        ["chore/deps", "Bump next to 16.1", "3h", DOWN],
        ["main", "Search by tag", "5h", UP],
      ];
      if (z === "s")
        return (
          <Col
            top={
              <span className="flex flex-col gap-1 pt-2">
                <span className="flex items-center gap-2">
                  <span className="block h-2.5 w-2.5 rounded-full" style={{ background: UP }} aria-hidden />
                  <Big v="Ready" size="m" />
                </span>
                <span className={`t-label ${INK2}`}>Production, 2 min ago</span>
              </span>
            }
            foot={<Pill v="1 building" tone="warn" />}
          />
        );
      // M: two rows, then the rest as one line (Figma round 15).
      return (
        <List spread>
          {rows.slice(0, z === "m" ? 2 : 5).map(([t, sub, r, c], i) => (
            <Item key={i} c={c} t={t} sub={sub} r={r} />
          ))}
          {z === "m" && <More>1 more: fix/mobile-nav, 1h</More>}
        </List>
      );
    },
  },
  "Docker containers": {
    head: "fieldnote compose",
    chip: (z) => (z === "s" ? null : <Pill v="5 of 7 running" tone="up" />),
    body: (z) => {
      const rows: [string, string, number | null, string, string][] = [
        ["web", "node:22-alpine", 0.12, "12%", "184 MB"],
        ["db", "postgres:17", 0.04, "4%", "312 MB"],
        ["worker", "python:3.13", 0.18, "18%", "220 MB"],
        ["cache", "redis:7", 0.01, "1%", "24 MB"],
        ["proxy", "caddy:2", 0, "0%", "18 MB"],
        ["search", "meilisearch", null, "", "Stopped"],
      ];
      if (z === "s")
        return (
          <Col
            top={<span className="pt-2"><Stat v="5" unit="of 7" sub="containers running" /></span>}
            foot={<Pill v="search stopped" />}
          />
        );
      const shown = z === "m" ? rows.slice(0, 3) : rows;
      return (
        <span className="flex h-full w-full min-w-0 flex-col">
          {z === "l" && (
            <span className={`mb-auto grid t-caption ${INK2} pt-4`} style={{ gridTemplateColumns: "minmax(0,1fr) 72px 44px 60px", columnGap: 8 }}>
              <span>Container</span>
              <span />
              <span className="text-right">CPU</span>
              <span className="text-right">Memory</span>
            </span>
          )}
          <span className={`grid items-center ${z === "m" ? "h-full content-between" : "mt-4"}`} style={{ gridTemplateColumns: "minmax(0,1fr) 72px 44px 60px", columnGap: 8, rowGap: z === "l" ? 10 : 6 }}>
            {shown.map(([n, img, p, cpu, mem]) => (
              <span key={n} className="contents">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="block h-2 w-2 shrink-0 rounded-full" style={{ background: p === null ? NEUTRAL : UP }} aria-hidden />
                  <span className="flex min-w-0 flex-col">
                    <span className={`t-title ${INK} truncate`}>{n}</span>
                    <span className={`t-caption ${INK2} truncate`}>{img}</span>
                  </span>
                </span>
                {p === null ? <span /> : <Meter p={Math.max(0.04, p * 2.5)} h={4} />}
                <span className={`t-label ${INK2} text-right tabular-nums`}>{cpu}</span>
                <span className={`t-label ${INK2} text-right tabular-nums whitespace-nowrap`}>{mem}</span>
              </span>
            ))}
          </span>
        </span>
      );
    },
  },
  "GitHub PRs": {
    head: "Pull requests",
    body: (z) => {
      const foot = <Pill v="4 open, 1 draft" />;
      const rows: [string, string, string, string][] = [
        ["#212 Saved searches", "Review requested", "2", WARNC],
        ["#209 Mobile nav", "Review requested", "5", WARNC],
        ["#207 Tag filters", "Approved", "1", UP],
        ["#204 Bump deps", "Changes requested", "3", DOWN],
      ];
      if (z === "s")
        return <Col top={<span className="pt-3"><Big v="2" unit="to review" /></span>} foot={foot} />;
      if (z === "m")
        return (
          <span className="fg-m-split">
            <Col top={<span className="pt-3"><Big v="2" unit="to review" /></span>} foot={foot} />
            <List spread>
              {rows.slice(0, 3).map(([t, sub, , c]) => (
                <Item key={t} c={c} t={t} sub={sub} />
              ))}
            </List>
          </span>
        );
      return (
        <Col
          top={
            <span className="flex items-end justify-between pt-2">
              <Big v="2" unit="to review" />
              {foot}
            </span>
          }
          foot={
            <List gap={12}>
              {rows.map(([t, sub, r, c]) => (
                <Item key={t} c={c} t={t} sub={`fieldnote-site, ${sub.toLowerCase()}`} r={`${r} comments`} />
              ))}
            </List>
          }
        />
      );
    },
  },
  "GitHub CI": {
    head: "CI, main",
    body: (z) => {
      const runs = <Pills seed={7} n={z === "s" ? 8 : 12} h={z === "l" ? 40 : 22} tones={(i) => (i === (z === "s" ? 5 : 8) ? DOWN : UP)} />;
      const head = (
        <span className="flex flex-col gap-1 pt-2">
          <span className="flex items-center gap-2">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2" style={{ borderColor: UP, color: UP }} aria-hidden>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.2l2.3 2.3 4.7-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            <Big v="Passing" size="m" />
          </span>
          <span className={`t-label ${INK2}`}>Run 418, 3 min ago</span>
        </span>
      );
      if (z === "s") return <Col top={head} foot={runs} />;
      const jobs: [string, string][] = [
        ["build", "1m 12s"],
        ["test", "2m 40s"],
        ["lint", "18s"],
        ["e2e", "4m 02s"],
      ];
      if (z === "m")
        return (
          <span className="fg-m-split">
            <Col top={head} foot={runs} />
            <List spread>
              {jobs.slice(0, 3).map(([j, t]) => (
                <Item key={j} c={UP} t={j} r={t} />
              ))}
            </List>
          </span>
        );
      return (
        <Col
          top={head}
          foot={
            <span className="flex flex-col gap-4">
              <List gap={10}>
                {jobs.map(([j, t]) => (
                  <Item key={j} c={UP} t={j} r={t} />
                ))}
              </List>
              <span className="flex flex-col gap-1.5">
                <Cap>Last 12 runs on main</Cap>
                {runs}
              </span>
            </span>
          }
        />
      );
    },
  },
  "GitHub stars": {
    head: "Stars",
    body: (z) => {
      const foot = <Pill v="38 this week" tone="up" arrow />;
      if (z === "s") return <Col top={<span className="pt-3"><Stat v="2,431" size="l" sub="fieldnote-site" /></span>} foot={foot} />;
      const spark = (h: number) => <Pills seed={15} n={z === "m" ? 10 : 14} h={h} />;
      if (z === "m")
        return (
          <span className="fg-m-split">
            <Col top={<span className="pt-3"><Stat v="2,431" size="l" sub="fieldnote-site" /></span>} foot={foot} />
            <span className="flex flex-col justify-end gap-1.5">
              {spark(70)}
              <Cap>New stars, last 10 weeks</Cap>
            </span>
          </span>
        );
      return (
        <Col
          top={
            <span className="flex items-end justify-between pt-2">
              <Stat v="2,431" sub="fieldnote-site" />
              {foot}
            </span>
          }
          foot={
            <span className="flex flex-col gap-4">
              <span className="flex flex-col gap-1.5">
                {spark(96)}
                <Cap>New stars, last 14 weeks</Cap>
              </span>
              <span className="grid grid-cols-3 gap-3 border-t border-[var(--ink-4)] pt-3">
                {[
                  ["Forks", "96"],
                  ["Watchers", "31"],
                  ["Issues", "14"],
                ].map(([k, v]) => (
                  <span key={k} className="flex flex-col gap-1">
                    <Cap>{k}</Cap>
                    <Big v={v} size="s" />
                  </span>
                ))}
              </span>
            </span>
          }
        />
      );
    },
  },
  "Netlify deploys": {
    head: "fieldnote-docs",
    body: (z) => {
      const head = (
        <span className="flex flex-col gap-1 pt-2">
          <span className="flex items-center gap-2">
            <span className="block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: UP }} aria-hidden />
            <Big v="Published" size="m" />
          </span>
          <span className={`t-label ${INK2}`}>Deploy 47, 4 min ago</span>
        </span>
      );
      const foot = <Pill v="main" icon={<BranchGlyph />} />;
      if (z === "s") return <Col top={head} foot={foot} />;
      const rows: [string, string, string, string][] = [
        ["Deploy 47", "main, Add the search guide", "4m", UP],
        ["Deploy 46", "main, Fix broken links", "2h", UP],
        ["Deploy 45", "preview, New sidebar", "1d", UP],
        ["Deploy 44", "main, Build failed", "1d", DOWN],
      ];
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={head} foot={z === "m" ? foot : undefined} />
          <List spread={z === "m"} gap={12}>
            {rows.slice(0, z === "m" ? 3 : 4).map(([t, sub, r, c]) => (
              <Item key={t} c={c} t={t} sub={z === "l" ? sub : undefined} r={r} />
            ))}
          </List>
        </span>
      );
    },
  },
  "Codex usage": {
    head: "Codex",
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Stat v="48%" sub="of weekly limit" /></span>} foot={<Dots n={5} />} />;
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={<span className="pt-3"><Stat v="48%" sub="of weekly limit" /></span>} foot={z === "m" ? <Dots n={5} /> : undefined} />
          <Limits
            z="m"
            rows={[
              ["5-hour limit", 0.21, "21%"],
              ["Weekly limit", 0.48, "48%"],
              ...(z === "l" ? ([["Code review", 0.1, "10%"]] as [string, number, string][]) : []),
            ]}
          />
          {z === "l" && <Cap>Weekly limit resets Thu 09:00</Cap>}
        </span>
      );
    },
  },
  Grok: {
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Big v="38" unit="%" /></span>} foot={<Cap>Chat, resets 22:40</Cap>} />;
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={<span className="pt-3"><Big v="38" unit="%" /></span>} foot={z === "m" ? <Cap>Chat, resets 22:40</Cap> : undefined} />
          <Limits
            z="m"
            rows={[
              ["Chat", 0.38, "38%"],
              ["Images", 0.6, "60%"],
              ["DeepSearch", 0.25, "25%"],
            ]}
          />
          {z === "l" && <Cap>SuperGrok plan, chat resets 22:40</Cap>}
        </span>
      );
    },
  },
  "Grok Build": {
    icon: "Cursor",
    body: (z) => {
      const run = (
        <span className="flex flex-col gap-0.5 pt-3">
          <span className="flex items-center gap-2">
            <span className="fg-spin" aria-hidden />
            <Big v="Running" size="m" />
          </span>
          <span className={`t-title ${INK}`}>Refactor search</span>
        </span>
      );
      if (z === "s") return <Col top={run} foot={<Cap>Step 2 of 4, 62% of limit</Cap>} />;
      const steps: [string, string][] = [
        ["Read the search module", UP],
        ["Plan the change", UP],
        ["Edit 6 files in fieldnote-api", ACCENT],
        ["Run the tests", NEUTRAL],
      ];
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={run} foot={<span className="flex flex-col gap-1.5"><Meter p={0.62} /><Cap>312 of 500 requests</Cap></span>} />
          <List spread={z === "m"} gap={10}>
            {steps.map(([t, c]) => (
              <Item key={t} c={c} t={t} />
            ))}
          </List>
        </span>
      );
    },
  },
  "API spend": {
    icon: Money16Regular,
    chip: (z) =>
      z === "s" ? null : (
        <span className="flex h-2 w-[150px] gap-1 overflow-hidden rounded-full" aria-hidden>
          <span className="block h-full rounded-full" style={{ width: "62%", background: ACCENT }} />
          <span className="block h-full rounded-full" style={{ width: "29%", background: "var(--ink)" }} />
          <span className="block h-full flex-1 rounded-full" style={{ background: TRACK }} />
        </span>
      ),
    body: (z) => {
      const big = <Stat v="$84.20" size={z === "s" ? "l" : "xl"} sub={z === "s" ? "this month" : undefined} />;
      if (z === "s") return <Col top={<span className="pt-3">{big}</span>} foot={<span className="flex flex-col gap-1.5"><Meter p={0.56} /><Cap>56% of $150</Cap></span>} />;
      const rows: [Brand | null, string, string, string][] = [
        ["Anthropic", "Anthropic", "$52.10", ACCENT],
        ["OpenAI", "OpenAI", "$24.60", "var(--ink)"],
        [null, "Other", "$7.50", TRACK],
      ];
      const list = (
        <List spread={z === "m"} gap={12}>
          {rows.map(([b, l, v, c]) => (
            <span key={l} className="flex items-center gap-2.5">
              <span className="block h-2 w-2 shrink-0 rounded-[2px]" style={{ background: c }} aria-hidden />
              {b ? <BrandLogo brand={b} className="h-4 w-4" /> : <Code16Regular className={`h-4 w-4 ${INK2}`} aria-hidden />}
              <span className={`t-label ${INK} flex-1`}>{l}</span>
              <span className={`t-title ${INK} tabular-nums`}>{v}</span>
            </span>
          ))}
        </List>
      );
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <span className="flex flex-col justify-end gap-1.5">
            {big}
            <span className="flex flex-col gap-1.5">
              <Cap>56% of $150</Cap>
              <Meter p={0.56} />
            </span>
          </span>
          {list}
        </span>
      );
    },
  },
  "Jira tickets": {
    head: "Assigned to you",
    icon: "Jira",
    chip: (z) => (z === "s" ? null : <Pill v="2 due today" tone="warn" />),
    body: (z) => {
      const rows: [string, string, string, string][] = [
        ["Card hover states", "FN-214", "In progress", WARNC],
        ["Refund webhook", "FN-209", "To do", NEUTRAL],
        ["Trial ended email copy", "FN-198", "In review", UP],
        ["Search empty state", "FN-193", "To do", NEUTRAL],
        ["Export to CSV", "FN-190", "To do", NEUTRAL],
      ];
      if (z === "s") return <Col top={<span className="pt-3"><Big v="5" unit="tickets" /></span>} foot={<Pill v="2 due today" tone="warn" />} />;
      return (
        <List spread>
          {rows.slice(0, z === "m" ? 2 : 5).map(([t, k, st, c]) => (
            <span key={k} className="flex min-w-0 items-center gap-2.5">
              <span className="block h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: UP }} aria-hidden />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={`t-title ${INK} truncate`}>{t}</span>
                <span className={`t-caption ${INK2}`}>{k}</span>
              </span>
              <State v={st} c={c} />
            </span>
          ))}
          {z === "m" && <More>1 more: Trial ended email copy</More>}
        </List>
      );
    },
  },
  "Slack unread": {
    head: "Slack",
    body: (z) => {
      const foot = <Pill v="3 mentions" tone="accent" />;
      if (z === "s") return <Col top={<span className="pt-3"><Big v="12" unit="unread" /></span>} foot={foot} />;
      const rows: [string, string, string][] = [
        ["# launch", "Lena: the build is green", "5"],
        ["# design", "Daniel: new hover states", "4"],
        ["Ana Okoye", "Can you check the copy?", "2"],
        ["# fieldnote-api", "Deploy finished", "1"],
      ];
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={<span className="pt-3"><Big v="12" unit="unread" /></span>} foot={z === "m" ? foot : undefined} />
          <List spread={z === "m"} gap={12}>
            {rows.slice(0, z === "m" ? 3 : 4).map(([t, sub, r]) => (
              <Item key={t} t={t} sub={z === "l" ? sub : undefined} r={r} />
            ))}
          </List>
        </span>
      );
    },
  },
  "Linear issues": {
    head: "Fieldnote team",
    body: (z) => {
      const ring = (d: number) => <Ring p={14 / 22} d={d} v="64%" sub="14 of 22" />;
      const chips = (
        <span className="flex gap-2">
          <Pill v="1 urgent" tone="down" />
          <Pill v="3 high" tone="warn" />
        </span>
      );
      if (z === "s") return <Col top={<span className="pt-1"><Big v="Cycle 12" size="m" /></span>} foot={<span className="flex flex-col gap-1.5"><Meter p={14 / 22} /><Cap>14 of 22 done, 4 days left</Cap></span>} />;
      const cycle = (
        <span className="flex flex-col gap-0.5">
          <Big v="Cycle 12" size="m" />
          <span className={`t-label ${INK2}`}>Ends Wednesday, 4 days left</span>
        </span>
      );
      if (z === "m")
        return (
          <span className="-mt-6 flex h-[calc(100%+24px)] w-full items-center gap-5">
            {ring(108)}
            <span className="flex h-full min-w-0 flex-1 flex-col justify-between">
              <span className="h-4" aria-hidden />
              {cycle}
              {chips}
            </span>
          </span>
        );
      return (
        <Col
          top={
            <span className="flex items-center gap-5 pt-2">
              {ring(96)}
              <span className="flex flex-col gap-3">
                {cycle}
                {chips}
              </span>
            </span>
          }
          foot={
            <List gap={10}>
              {(
                [
                  ["FN-88 Search returns stale results", "Urgent", DOWN],
                  ["FN-84 Saved search limits", "High", WARNC],
                  ["FN-81 Tag colour picker", "High", WARNC],
                ] as const
              ).map(([t, p, c]) => (
                <Item key={t} c={c} t={t} r={<State v={p} c={c} />} rChip />
              ))}
            </List>
          }
        />
      );
    },
  },
  "Next meeting": {
    head: "Google Meet",
    chip: (z) => (z === "s" ? null : <Pill v="in 18 min" icon={<ClockGlyph />} />),
    body: (z) => {
      const head = (
        <span className="flex flex-col gap-0.5">
          <Big v="Launch sync" size={z === "s" ? "s" : "m"} />
          <span className={`t-label ${INK2}`}>21:45 to 22:15{z === "s" ? "" : ", 4 people"}</span>
        </span>
      );
      const join = (
        <span className="fg-join t-title">
          <Video16Regular aria-hidden /> Join
        </span>
      );
      if (z === "s") return <Col top={<span className="pt-3">{head}</span>} foot={<span className="flex items-center justify-between"><Pill v="in 18 min" icon={<ClockGlyph />} /></span>} />;
      const people = avatars(["HI", "AM", "SO", "+1"]);
      if (z === "m")
        return (
          <Col
            top={<span className="pt-3">{head}</span>}
            foot={
              <span className="flex items-end justify-between">
                {people}
                {join}
              </span>
            }
          />
        );
      return (
        <Col
          top={
            <span className="flex flex-col gap-3 pt-3">
              {head}
              <span className="flex items-center justify-between">
                {people}
                {join}
              </span>
            </span>
          }
          foot={
            <span className="flex flex-col gap-2 border-t border-[var(--ink-4)] pt-3">
              <Cap>Later</Cap>
              <List gap={10}>
                <Item t="Design review" sub="Mon 10:00, Zoom" r={<BrandLogo brand="Zoom" className="h-4 w-4" />} rChip />
                <Item t="Fieldnote standup" sub="Mon 11:30, Teams" r={<BrandLogo brand="Microsoft Teams" className="h-4 w-4" />} rChip />
              </List>
            </span>
          }
        />
      );
    },
  },
  "Stripe revenue": {
    head: "Stripe",
    body: (z) => {
      const big = <Big v="$1,248" size={z === "s" ? "l" : "l"} />;
      const chip = <Pill v="18%" tone="up" arrow />;
      const bars = (h: number) => <Pills seed={21} n={7} h={h} hi={6} labels={["S", "M", "T", "W", "T", "F", "S"]} />;
      if (z === "s") return <Col top={<span className="pt-3">{big}</span>} foot={chip} />;
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between gap-4"}>
          <span className="flex flex-col justify-end gap-2">
            {big}
            <span className="flex items-center gap-2">
              {chip}
              {z === "l" && <Cap>vs last Saturday</Cap>}
            </span>
          </span>
          <span className="flex flex-col justify-end">{bars(z === "m" ? 88 : 120)}</span>
          {z === "l" && (
            <span className="grid grid-cols-3 gap-3 border-t border-[var(--ink-4)] pt-3">
              {[
                ["MRR", "$8,420"],
                ["Customers", "312"],
                ["Refunds", "1"],
              ].map(([k, v]) => (
                <span key={k} className="flex flex-col gap-1">
                  <Cap>{k}</Cap>
                  <Big v={v} size="s" />
                </span>
              ))}
            </span>
          )}
        </span>
      );
    },
  },
  "Live users": {
    head: "Live now",
    body: (z) => {
      const num = (
        <span className="flex items-center gap-3 pt-3">
          <Big v="37" />
          <span className="fg-live" aria-hidden />
        </span>
      );
      if (z === "s") return <Col top={num} foot={<Cap>on fieldnote.app</Cap>} />;
      const pages: [string, string][] = [
        ["/", "18"],
        ["/search", "9"],
        ["/docs/setup", "6"],
        ["/pricing", "4"],
      ];
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={num} foot={<Cap>on fieldnote.app</Cap>} />
          <List spread={z === "m"} gap={10}>
            {pages.slice(0, z === "m" ? 3 : 4).map(([p, n]) => (
              <Item key={p} t={p} r={n} mono />
            ))}
          </List>
        </span>
      );
    },
  },
  "Product Hunt rank": {
    head: "Rank",
    body: (z) => {
      const top = <span className="pt-3"><Stat v="#3" sub="412 upvotes" /></span>;
      const foot = <Pill v="28 last hour" tone="up" arrow />;
      if (z === "s") return <Col top={top} foot={foot} />;
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between gap-4"}>
          <Col top={top} foot={foot} />
          <span className="flex flex-col justify-end gap-1.5">
            <Pills seed={18} n={12} h={z === "m" ? 76 : 110} />
            <Cap>Upvotes by hour since 00:01 PT</Cap>
          </span>
        </span>
      );
    },
  },
  "Sentry errors": {
    head: "Errors, 24h",
    body: (z) => {
      const top = <span className="pt-3"><Big v="14" unit="events" /></span>;
      const foot = <Pill v="3 new issues" tone="down" />;
      if (z === "s") return <Col top={top} foot={foot} />;
      const rows: [string, string, string][] = [
        ["TypeError: tag is undefined", "fieldnote-site", "8"],
        ["Search timed out", "fieldnote-api", "4"],
        ["ChunkLoadError", "fieldnote-site", "2"],
      ];
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={top} foot={foot} />
          <List spread={z === "m"} gap={12}>
            {rows.map(([t, sub, r]) => (
              <Item key={t} c={DOWN} t={t} sub={sub} r={r} mono />
            ))}
          </List>
        </span>
      );
    },
  },
  "Uptime status": {
    head: "Uptime",
    icon: Globe16Regular,
    body: (z) => {
      const top = (
        <span className="flex flex-col gap-0.5 pt-3">
          <span className="flex items-center gap-2">
            <span className="block h-2.5 w-2.5 rounded-full" style={{ background: UP }} aria-hidden />
            <Big v="All up" size="m" />
          </span>
          <span className={`t-label ${INK2}`}>99.98% in 30 days</span>
        </span>
      );
      const bars = (h: number) => (
        <span className="flex w-full items-stretch gap-[2px]" style={{ height: h }} aria-hidden>
          {Array.from({ length: 30 }, (_, i) => (
            <span key={i} className="block flex-1 rounded-[1px]" style={{ background: i === 19 ? WARNC : UP }} />
          ))}
        </span>
      );
      if (z === "s") return <Col top={top} foot={bars(18)} />;
      const sites: [string, string][] = [
        ["fieldnote.app", "142 ms"],
        ["api.fieldnote.app", "88 ms"],
        ["docs.fieldnote.app", "96 ms"],
      ];
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={top} foot={bars(z === "m" ? 18 : 28)} />
          <List spread={z === "m"} gap={12}>
            {sites.map(([t, r]) => (
              <Item key={t} c={UP} t={t} r={r} />
            ))}
          </List>
        </span>
      );
    },
  },
  "Shopify orders": {
    head: (z) => (z === "s" ? "Orders" : "Shopify orders"),
    body: (z) => {
      const top = <span className="pt-3"><Big v="27" /></span>;
      const foot = <Cap>Today, 3 still to send</Cap>;
      if (z === "s") return <Col top={top} foot={foot} />;
      const rows: [string, string, string][] = [
        ["#1042 Linen tote", "Paid, to send", "$48.00"],
        ["#1041 Field notebook x3", "Paid, to send", "$36.00"],
        ["#1040 Desk mat", "Sent", "$29.00"],
        ["#1039 Pen set", "Sent", "$18.00"],
      ];
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={<span className="pt-3"><Stat v="27" sub="$1,032 in sales" /></span>} foot={foot} />
          <List spread={z === "m"} gap={12}>
            {rows.slice(0, z === "m" ? 3 : 4).map(([t, sub, r]) => (
              <Item key={t} c={sub === "Sent" ? UP : WARNC} t={t} sub={z === "l" ? sub : undefined} r={r} />
            ))}
          </List>
        </span>
      );
    },
  },
  "Site visitors": {
    head: (z) => (z === "s" ? "Visitors" : "Site visitors"),
    body: (z) => {
      const top = <span className="pt-3"><Big v="42" unit="now" /></span>;
      const foot = <Cap>1,906 so far today</Cap>;
      if (z === "s") return <Col top={top} foot={foot} />;
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between gap-4"}>
          <Col top={top} foot={foot} />
          <span className="flex flex-col justify-end gap-1.5">
            <Pills seed={31} n={z === "m" ? 12 : 22} h={z === "m" ? 76 : 100} />
            <Cap>Visitors by hour, fieldnote.app</Cap>
          </span>
          {z === "l" && (
            <List gap={8}>
              <Item t="/" r="812" mono />
              <Item t="/search" r="403" mono />
              <Item t="/docs" r="221" mono />
            </List>
          )}
        </span>
      );
    },
  },
  "AI limits": {
    icon: Sparkle16Regular,
    body: (z) => {
      const top = <span className="pt-3"><Big v="62" unit="%" /></span>;
      const foot = <Cap>Claude Code, resets 23:19</Cap>;
      if (z === "s") return <Col top={top} foot={foot} />;
      const tools: [Brand, string, number][] = [
        ["Claude Code", "Claude Code", 0.62],
        ["Codex", "Codex", 0.48],
        ["Cursor", "Grok Build", 0.62],
        ["GitHub Copilot", "Copilot", 0.4],
        ["Gemini", "Gemini", 0.24],
      ];
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={top} foot={foot} />
          <span className="grid w-full items-center gap-x-2.5" style={{ gridTemplateColumns: "16px minmax(0,1fr) 64px 32px", rowGap: z === "m" ? 6 : 14 }}>
            {tools.slice(0, z === "m" ? 4 : 5).map(([b, l, p]) => (
              <span key={l} className="contents">
                <BrandLogo brand={b} className="h-4 w-4" />
                <span className={`t-label ${INK} truncate`}>{l}</span>
                <Meter p={p} h={4} />
                <span className={`t-label ${INK2} text-right tabular-nums`}>{Math.round(p * 100)}%</span>
              </span>
            ))}
          </span>
        </span>
      );
    },
  },
  "Total revenue": {
    icon: Money16Regular,
    chip: (z) => (z === "s" ? null : <Pill v="12% vs last Sat" tone="up" arrow />),
    body: (z) => {
      const stores: [Brand | "Paddle" | "Lemon", string][] = [
        ["Stripe", "$742.00"],
        ["Paddle", "$398.50"],
        ["Lemon", "$144.00"],
      ];
      const split = (
        <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {stores.map(([b, v]) => (
            <span key={b} className={`inline-flex items-center gap-1.5 t-label ${INK}`}>
              {b === "Paddle" ? <PaddleGlyph /> : b === "Lemon" ? <LemonGlyph /> : <BrandLogo brand={b as Brand} className="h-4 w-4" />}
              {v}
            </span>
          ))}
        </span>
      );
      if (z === "s") return <Col top={<span className="pt-3"><Stat v="$1,284" size="l" sub="today" /></span>} foot={<Pill v="12% vs last Sat" tone="up" arrow />} />;
      return (
        <Col
          top={<span className="pt-3"><Big v="$1,284.50" unit="today" /></span>}
          foot={
            z === "m" ? (
              split
            ) : (
              <span className="flex flex-col gap-4">
                <span className="flex flex-col gap-1.5">
                  <Pills seed={41} n={14} h={90} />
                  <Cap>Sales by hour, all stores</Cap>
                </span>
                {split}
              </span>
            )
          }
        />
      );
    },
  },
  "Search Console": {
    head: (z) => (z === "s" ? "Clicks" : "Search Console"),
    body: (z) => {
      const top = (
        <span className="flex flex-col items-start gap-2 pt-2">
          <Big v="2,431" size="l" />
          <Pill v="9%" tone="up" arrow />
        </span>
      );
      const foot = <Cap>Last 28 days</Cap>;
      if (z === "s") return <Col top={top} foot={foot} />;
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between gap-4"}>
          <Col top={top} foot={foot} />
          <span className="flex flex-col justify-end gap-2">
            {(
              [
                ["Shown", "48.2K"],
                ["Click rate", "5.0%"],
                ["Position", "11.4"],
              ] as const
            ).map(([k, v]) => (
              <span key={k} className="flex items-baseline justify-between">
                <Cap>{k}</Cap>
                <Big v={v} size="s" />
              </span>
            ))}
          </span>
          {z === "l" && (
            <List gap={8}>
              <Item t="field notes app" r="312" />
              <Item t="fieldnote" r="288" />
              <Item t="notes with tags" r="96" />
            </List>
          )}
        </span>
      );
    },
  },
  "Supabase usage": {
    head: (z) => (z === "s" ? "Database" : "Supabase usage"),
    body: (z) => {
      const top = <span className="pt-3"><Big v="412" unit="MB" /></span>;
      const foot = (
        <span className="flex flex-col gap-2">
          <Meter p={0.82} tone={WARNC} />
          <Cap>82% of 500 MB</Cap>
        </span>
      );
      if (z === "s") return <Col top={top} foot={foot} />;
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={top} foot={foot} />
          <Limits
            z="m"
            rows={[
              ["Storage", 0.31, "0.3 GB"],
              ["Egress", 0.46, "2.3 GB"],
              ...(z === "l" ? ([["API today", 0.2, "41K"]] as [string, number, string][]) : []),
            ]}
          />
          {z === "l" && <Cap>fieldnote-api, usage resets on 1 Jan</Cap>}
        </span>
      );
    },
  },
  "LeetCode streak": {
    head: "LeetCode",
    body: (z) => {
      const top = <span className="pt-3"><Big v="46" unit="days" /></span>;
      const foot = <Cap>Solved 2 today</Cap>;
      if (z === "s") return <Col top={top} foot={foot} />;
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={top} foot={foot} />
          <Limits
            z="m"
            rows={[
              ["Easy", 0.7, "182"],
              ["Medium", 0.45, "241"],
              ["Hard", 0.15, "38"],
            ]}
          />
          {z === "l" && (
            <span className="flex flex-col gap-1.5">
              <Contrib weeks={18} cell={10} gap={3} />
              <Cap>Last 18 weeks</Cap>
            </span>
          )}
        </span>
      );
    },
  },
  DeepSeek: {
    chip: (z) => (z === "s" ? null : <Pill v="Pay as you go" />),
    body: (z) => {
      const rows: [string, number, string][] = [
        ["Balance", 0.74, "$18.40"],
        ["Spent today", 0.4, "$0.41"],
        ["Cache hits", 0.64, "64%"],
      ];
      if (z === "s") return <Col top={<span className="pt-3"><Stat v="$18.40" size="l" sub="balance" /></span>} foot={<Cap>$0.41 today, 64% cache hits</Cap>} />;
      return (
        <Col
          top={<Limits z="m" rows={rows} fill={z === "m"} loose={z === "l"} />}
          foot={z === "l" ? <span className="flex flex-col gap-1.5"><Pills seed={51} n={14} h={80} /><Cap>Spend, last 14 days</Cap></span> : undefined}
          gap={z === "m" ? 0 : 16}
        />
      );
    },
  },
  ChatGPT: {
    icon: "OpenAI",
    body: (z) => {
      const top = <span className="pt-3"><Big v="56" unit="%" /></span>;
      const foot = <Cap>Thinking, resets Mon</Cap>;
      if (z === "s") return <Col top={top} foot={foot} />;
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={top} foot={foot} />
          <Limits
            z={z === "m" ? "s" : "m"}
            fill={z === "m"}
            rows={[
              ["Thinking", 0.56, "56%"],
              ["Deep research", 0.2, "20%"],
              ["Images", 0.35, "35%"],
            ]}
          />
        </span>
      );
    },
  },
  Gemini: {
    body: (z) => {
      const top = <span className="pt-3"><Big v="24" unit="%" /></span>;
      const foot = <Cap>Pro model, resets 03:00</Cap>;
      if (z === "s") return <Col top={top} foot={foot} />;
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between"}>
          <Col top={top} foot={foot} />
          <Limits
            z={z === "m" ? "s" : "m"}
            fill={z === "m"}
            rows={[
              ["Pro prompts", 0.24, "24%"],
              ["Deep Research", 0.5, "50%"],
              ["Video", 0.33, "1 of 3"],
            ]}
          />
        </span>
      );
    },
  },
  "GitHub Copilot": {
    chip: (z) => (z === "s" ? null : <Pill v="Pro plan" />),
    body: (z) => {
      const rows: [string, number, string][] = [
        ["Requests", 184 / 300, "184 of 300"],
        ["Weekly", 0.4, "40%"],
        ["Session", 0.25, "25%"],
      ];
      if (z === "s") return <Col top={<span className="pt-3"><Stat v="184" size="l" sub="of 300 requests" /></span>} foot={<Cap>Resets 1 Jan, 00:00 UTC</Cap>} />;
      return <Col top={<Limits z="m" rows={rows} fill={z === "m"} loose={z === "l"} />} foot={z === "l" ? <Cap>Premium requests reset 1 Jan, 00:00 UTC</Cap> : undefined} />;
    },
  },
  Antigravity: {
    chip: (z) => (z === "s" ? null : <Pill v="AI Pro" />),
    body: (z) => {
      const rows: [string, number, string][] = [
        ["Gemini models", 0.38, "38%"],
        ["Claude and GPT", 0.52, "52%"],
        ["Weekly", 0.22, "22%"],
      ];
      if (z === "s") return <Col top={<span className="pt-3"><Big v="52" unit="%" /></span>} foot={<Cap>Claude and GPT, 5-hour</Cap>} />;
      return <Col top={<Limits z="m" rows={rows} fill={z === "m"} loose={z === "l"} />} foot={z === "l" ? <Cap>5-hour quotas reset 23:05</Cap> : undefined} />;
    },
  },
  "Devin Desktop": {
    chip: (z) => (z === "s" ? null : <Pill v="Pro plan" />),
    body: (z) => {
      const rows: [string, number | null, string][] = [
        ["Daily", 0.55, "55%"],
        ["Weekly", 0.31, "31%"],
        ["Extra usage", null, "Off"],
      ];
      if (z === "s") return <Col top={<span className="pt-3"><Big v="55" unit="%" /></span>} foot={<Cap>Daily quota, resets 00:00</Cap>} />;
      return <Col top={<Limits z="m" rows={rows} fill={z === "m"} loose={z === "l"} />} foot={z === "l" ? <Cap>Devin Desktop was Windsurf</Cap> : undefined} />;
    },
  },
  "Mistral Vibe": {
    chip: (z) => (z === "s" ? null : <Pill v="Pro plan" />),
    body: (z) => {
      const rows: [string, number, string][] = [
        ["Code", 0.44, "44%"],
        ["Messages", 0.18, "18%"],
        ["Web searches", 0.3, "30%"],
      ];
      if (z === "s") return <Col top={<span className="pt-3"><Big v="44" unit="%" /></span>} foot={<Cap>Code mode, today</Cap>} />;
      return <Col top={<Limits z="m" rows={rows} fill={z === "m"} loose={z === "l"} />} foot={z === "l" ? <Cap>Mistral Vibe was Le Chat</Cap> : undefined} />;
    },
  },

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
  "Day progress": {
    icon: Hourglass16Regular,
    chip: (z) => (z === "s" ? null : <Pill v="Sat 5 Dec" />),
    body: (z) => {
      const rows: [string, number][] = [
        ["Day", 0.89],
        ["Week", 0.84],
        ["Month", 0.16],
        ["Year", 0.93],
      ];
      if (z === "s") return <Col top={<span className="pt-3"><Big v="89" unit="% of today" /></span>} foot={<Meter p={0.89} />} />;
      return (
        <span className="grid w-full content-between items-center gap-x-3" style={{ gridTemplateColumns: "56px minmax(0,1fr) 36px", rowGap: z === "m" ? 6 : 18 }}>
          {rows.map(([l, p]) => (
            <span key={l} className="contents">
              <span className={`t-label ${INK}`}>{l}</span>
              <Meter p={p} tone="#D8578A" />
              <span className={`t-label ${INK2} text-right tabular-nums`}>{Math.round(p * 100)}%</span>
            </span>
          ))}
        </span>
      );
    },
  },
  Tides: {
    icon: Water16Regular,
    chip: (z) => (z === "s" ? null : <Pill v="The Battery, NY" />),
    body: (z) => {
      const curve = (h: number) => (
        <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="block w-full" style={{ height: h }} aria-hidden>
          <path d="M0,22 C12,22 18,6 30,6 C42,6 48,24 60,24 C72,24 80,8 92,8 L100,9" fill="none" stroke="var(--accent)" strokeWidth="1.75" vectorEffect="non-scaling-stroke" />
          <circle cx="66" cy="21" r="2.2" fill="var(--accent)" />
        </svg>
      );
      if (z === "s") return <Col top={<span className="pt-3"><Big v="3.3" unit="ft" /></span>} foot={<Cap>Rising, high at 23:42</Cap>} />;
      return (
        <Col
          top={curve(z === "m" ? 50 : 120)}
          foot={
            <span className="flex justify-between">
              <Cap>Low 17:36, 0.6 ft</Cap>
              <Cap>Now 3.3 ft</Cap>
              <Cap>High 23:42, 4.4 ft</Cap>
            </span>
          }
        />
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

function BranchGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="4.5" cy="3.5" r="1.75" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="4.5" cy="12.5" r="1.75" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="11.5" cy="5.5" r="1.75" stroke="currentColor" strokeWidth="1.3" />
      <path d="M4.5 5.25v5.5M11.5 7.25c0 2.5-3 2.5-6 3.6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
function ClockGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 4.5V8l2.25 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
/** Paddle and Lemon Squeezy marks from the Figma Foundations logos, drawn in ink. */
function PaddleGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden>
      <path fill="currentColor" d="M1.97 6.59v.7a3.29 3.29 0 0 1 3.29 3.28h.66a3.29 3.29 0 0 1 3.29-3.27v-.71a3.29 3.29 0 0 1-3.29-3.27h-.66a3.29 3.29 0 0 1-3.29 3.27ZM10.92 2.09H5.26V0h5.66c3.98 0 7.11 3.11 7.11 6.93s-3.13 6.93-7.11 6.93H7.63V20H5.26v-8.24h5.66c2.77 0 4.74-1.96 4.74-4.83s-1.97-4.84-4.74-4.84Z" />
    </svg>
  );
}
function LemonGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden>
      <path fill="currentColor" d="m6.24 9.03 1.98-5.43a2.6 2.6 0 0 0-.05-1.95C7.53.15 5.79-.33 4.41.22 3.04.77 2.26 2.03 2.93 3.59l2.35 5.47c.18.42.81.4.96-.03Zm1.4.91 5.45-2.31c1.81-.77 2.27-3.08.85-4.41l-.06-.05c-1.39-1.29-3.68-.84-4.47.86L6.96 9.28c-.19.42.25.85.68.66Zm.31.73 5.54-2.09c1.84-.7 3.85.62 3.82 2.53v.08c-.04 1.86-1.99 3.11-3.79 2.45l-5.56-2.03a.5.5 0 0 1-.01-.94Zm-.32 1.61 5.36 2.48c.62.28 1.12.79 1.39 1.42.64 1.5-.24 3.03-1.61 3.58-1.37.55-2.84.2-3.51-1.36l-2.34-5.47c-.18-.43.27-.84.71-.65Z" />
    </svg>
  );
}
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
