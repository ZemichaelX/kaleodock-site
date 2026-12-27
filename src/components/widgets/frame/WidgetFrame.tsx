"use client";

/**
 * WidgetFrame: the one layout every catalogue widget face is drawn in (round 16).
 *
 * Spec: docs/claude/widget-layout-rules.md, Figma Foundations > "Widget spacing"
 * (446:782). Checked by scripts/widget-spacing.mjs against /dev/widget-audit.
 *
 * ---------------------------------------------------------------------------
 * API
 * ---------------------------------------------------------------------------
 *
 *   <WidgetFrame
 *     size="S" | "M" | "L"          the tile: 164x164, 344x164, 344x344
 *     icon={<KitMonitor16 />}      16 to 20 px Kitset glyph, or a mark from ./logos
 *     title="Screen time"           Text/Label, ink secondary, one line
 *     chip={<Chip>Good</Chip>}      optional, at most one thing on the right:
 *                                   a Chip, Toggle, Segmented, IconButton or KeyCap
 *     footer={<Text kind="caption">...</Text>}   optional, pinned to the bottom
 *     gap={8}                       gap between body children, from GAPS only;
 *                                   default BODY_GAP[size] (S/M 8, L 12)
 *     exception="clock" | "calculator" | "specimen" | "chartRow"   written exceptions only
 *     code                          the face shows code text (JetBrains Mono, <Code>);
 *                                   only for the 14 widgets in CODE_WIDGETS
 *     aside={...}                   M only: a full-height column on the right that
 *                                   starts at the top inset (Calculator's keypad)
 *     surface="host" | "glass"      "host" (default): the parent draws the glass and
 *                                   its 1 px rim (the /widgets card); "glass": the frame
 *                                   draws the Glass Clear recipe itself (.kwidget)
 *   >
 *     body children, stacked from the top
 *   </WidgetFrame>
 *
 * Fixed by the frame, never by a face:
 * - Inset 16 from the tile's outer edge (the 1 px rim sits inside, content at 17).
 * - Header to body: S/M 12, L 16 (HEAD_GAP). The same gap sits above the footer.
 * - The body sits right under the header, aligned to the top, and fills the height:
 *   spare space collects at its bottom as one calm area. exception="chartRow" is the
 *   one exception: the body's content sits on its bottom edge, the calm area above.
 * - Gaps come from GAPS (0, 4, 8, 12, 16, 24, 32) and are typed, so a free number
 *   does not compile. Stack and Row take the same Gap type.
 * - Vertical stacks never spread with space-between (Stack has no such option).
 *
 * Heroes: one style per size, chosen by the frame, so a face can't pick a size.
 *   <Hero unit="Mb/s">84.2</Hero>     a value       S/M Display/L 36, L Display/XL 48
 *                                     (proportional: proportional figures for a reading that never
 *                                     ticks, a duration such as 5h 12m; round 16, text slack)
 *   <RingValue>12:30</RingValue>      value in a ring  S/M 26, L 36
 *   <HeroPhrase>Light breeze</HeroPhrase>  3+ words or 2 lines  S/M 18, L 26
 *   <ClockHero>21:27</ClockHero>      exception="clock" only, Display/Hero 64
 *   <CalcResult>186</CalcResult>      exception="calculator" only, Display/XL 48 at every size
 *                                     (fit={value}: a live calculator's longer result steps down)
 *   <Specimen>Sonder</Specimen>       exception="specimen" only (Word of the day)
 *
 * Text: <Text kind="title|body|label|caption" tone="primary|secondary|...">, the
 * Figma ramp (Text/Title 14/18, Text/Body 13/18, Text/Label 12/16, Text/Caption
 * 11/14) and <Small> for a Display/S 18 figure that is not the hero (a stat in a
 * well). <Code size="xl|l|m|s"> for code text, in frames with `code` only.
 *
 * Migrating a face: one file per category in ./faces, export a
 * Record<string, Face> and add it to ./faces/index.ts. A Face is a component
 * that takes { size } and returns a <WidgetFrame>. The host (/widgets cards,
 * the detail sheet, /dev/widget-audit) renders it through FrameFace, which
 * supplies the Coming soon chip, so faces never draw it. Pieces (Chip, Toggle,
 * Segmented, Well, Meter, Bars, Ring...) are in ./parts. Everything renders
 * <span>s, because the card on /widgets is a <button>.
 * ---------------------------------------------------------------------------
 */

import { KitHourglass16 } from "@/components/icons/kitset/KitHourglass16";
import { KitMonitor16 } from "@/components/icons/kitset/KitMonitor16";
import { createContext, useContext, type ComponentType, type CSSProperties, type ReactNode } from "react";
// Round 16, detail view: a sample string the widget's behaviour names shows its live value there (the timer's "12:30").
import { useLiveText } from "../detail/context";

export type WidgetSize = "S" | "M" | "L";

/** The gap scale. Nothing else. 0 only for a label stacked over a small value. */
export const GAPS = [0, 4, 8, 12, 16, 24, 32] as const;
export type Gap = (typeof GAPS)[number];

/** Inset from the tile's outer edge to the content, every size. */
export const INSET = 16;
/** Header to body (and body to footer). */
export const HEAD_GAP: Record<WidgetSize, Gap> = { S: 12, M: 12, L: 16 };
/** The default gap between body children. */
export const BODY_GAP: Record<WidgetSize, Gap> = { S: 8, M: 8, L: 12 };
/** Tile sizes in px. */
export const TILE: Record<WidgetSize, { w: number; h: number }> = { S: { w: 164, h: 164 }, M: { w: 344, h: 164 }, L: { w: 344, h: 344 } };
/** Hero font sizes per size, by kind (what the spacing test expects). */
export const HERO_PX = {
  value: { S: 36, M: 36, L: 48 },
  ring: { S: 26, M: 26, L: 36 },
  /** Round 25: a time in a ring that Figma sets at Display/S 18 at every size (Focus timer). */
  ringTime: { S: 18, M: 18, L: 18 },
  phrase: { S: 18, M: 18, L: 26 },
  clock: { S: 64, M: 64, L: 64 },
  calc: { S: 48, M: 48, L: 48 },
  specimen: { S: 36, M: 48, L: 48 },
} as const satisfies Record<string, Record<WidgetSize, number>>;
export type HeroKind = keyof typeof HERO_PX;
/**
 * Round 25: the painted size of a widget's ring, gauge or dial (widget-layout-rules.md,
 * "Rings, gauges and dials: 88 at S and M, 120 at L, in every widget"; Figma draws each
 * in an 88 or 120 frame). Ring (./parts) snaps a hero ring to it.
 */
export const RING_PX: Record<WidgetSize, number> = { S: 88, M: 88, L: 120 };

/** The written exceptions (widget-layout-rules.md, "Written exceptions"). */
export type Exception = "clock" | "calculator" | "specimen" | "chartRow";

/** The widgets that may set code text in JetBrains Mono (owner, round 18). */
export const CODE_WIDGETS = [
  "Dev servers",
  "UUID",
  "Regex tester",
  "JSON formatter",
  "Base64",
  "Terminal",
  "Colour codes",
  "Port monitor",
  "Git branch",
  "Build status",
  "Pull requests",
  "Docker containers",
  "Snippets",
  "Colour picker",
] as const;

/**
 * A catalogue widget's face on the frame: its header icon (also used outside the
 * card, in the detail sheet) and the view, which returns a <WidgetFrame> per size.
 */
export type Face = {
  /** The header icon, the 16 px drawing (Kitset). */
  icon: ComponentType<{ className?: string }>;
  /** The same icon's 20 px drawing, for 20 px rows (the detail view's "More like this"). */
  icon20?: ComponentType<{ className?: string }>;
  View: ComponentType<{ size: WidgetSize }>;
};

/* ---------- Context ---------- */

type FrameCtx = { size: WidgetSize; exception?: Exception; code: boolean };
const Ctx = createContext<FrameCtx>({ size: "M", code: false });
/** The frame a piece sits in (size, exception, code). */
export const useFrame = () => useContext(Ctx);

/** What the host tells a face: the widget's name and whether it is coming soon. */
export type HostInfo = { name: string; soon: boolean; live: boolean };
const Host = createContext<HostInfo>({ name: "", soon: false, live: false });
export const HostProvider = Host.Provider;
export const useHost = () => useContext(Host);

const DEV = process.env.NODE_ENV !== "production";
function warn(msg: string) {
  if (DEV && typeof console !== "undefined") console.error(`[WidgetFrame] ${msg}`);
}

/* ---------- The frame ---------- */

export type FrameProps = {
  size: WidgetSize;
  icon: ReactNode;
  title: ReactNode;
  chip?: ReactNode;
  footer?: ReactNode;
  gap?: Gap;
  exception?: Exception;
  code?: boolean;
  aside?: ReactNode;
  surface?: "host" | "glass";
  /**
   * A coming-soon S card's Coming soon chip always sits at the header's right end
   * (overnight round, owner: never in the footer). "wrap" lets an S title too long to
   * share the header with the chip take a second line, so the name is never shortened
   * (round 44, owner). Ignored on M and L.
   */
  soon?: "head" | "wrap";
  children?: ReactNode;
};

/**
 * The Coming soon chip: an hourglass and "Coming soon" on M and L. On S the
 * hourglass alone (named for screen readers), so the S title keeps its room.
 */
export function SoonChip({ size }: { size: WidgetSize }) {
  if (size === "S")
    return (
      <span className="wf-chip wf-label is-icon" data-tone="neutral" data-wf-soon="" role="img" aria-label="Coming soon" title="Coming soon">
        <KitHourglass16 aria-hidden />
      </span>
    );
  return (
    <span className="wf-chip wf-label" data-tone="neutral" data-wf-soon="">
      <KitHourglass16 aria-hidden />
      Coming soon
    </span>
  );
}

export function WidgetFrame({ size, icon, title, chip, footer, gap, exception, code = false, aside, surface = "host", soon = "head", children }: FrameProps) {
  const host = useHost();
  if (aside && size !== "M") warn(`${host.name}: aside is for M only`);
  const wrap = host.soon && size === "S" && soon === "wrap";
  const right = host.soon ? <SoonChip size={size} /> : chip;
  // Owner (after the overnight round): a coming-soon S card says so in words too. Its footer row
  // is the Coming soon chip, in place of the footer it would have (a card with no footer gets the
  // row), so a small card never reads as a working widget at phone size. The header hourglass stays
  // the card's accessible "Coming soon"; the chip repeats it for the eye only.
  const soonFoot = host.soon && size === "S";
  const foot = soonFoot ? (
    <span className="wf-foot" data-wf-slot="footer" data-soon-foot="">
      <span aria-hidden className="contents">
        <SoonChip size="M" />
      </span>
    </span>
  ) : (
    footer && (
      <span className="wf-foot" data-wf-slot="footer">
        {footer}
      </span>
    )
  );
  const titleText = useLiveText(title);
  const style = { "--wf-head-gap": `${HEAD_GAP[size]}px`, "--wf-gap": `${gap ?? BODY_GAP[size]}px` } as CSSProperties;
  const header = (
    <span className="wf-head" data-wf-slot="header" data-wrap={wrap ? "" : undefined}>
      <span className="wf-head-icon" aria-hidden>
        {icon}
      </span>
      <span className="wf-head-title wf-label">{titleText}</span>
      {right && <span className="wf-head-chip">{right}</span>}
    </span>
  );
  const body = (
    <span className="wf-body" data-wf-slot="body" data-exception={exception}>
      {children}
    </span>
  );
  return (
    <Ctx.Provider value={{ size, exception, code }}>
      <span
        className={`wf ${surface === "glass" ? "kwidget wf-glass" : ""}`}
        data-wf=""
        data-size={size}
        data-exception={exception}
        data-code={code ? "" : undefined}
        data-widget={host.name || undefined}
        data-soon={host.soon ? "" : undefined}
        style={style}
      >
        {aside ? (
          <span className="wf-split">
            <span className="wf-main">
              {header}
              {body}
              {foot}
            </span>
            <span className="wf-aside" data-wf-slot="aside">
              {aside}
            </span>
          </span>
        ) : (
          <>
            {header}
            {body}
            {foot}
          </>
        )}
      </span>
    </Ctx.Provider>
  );
}

/* ---------- Layout ---------- */

type Align = "start" | "center" | "end" | "baseline" | "stretch";

/** A vertical stack. `justify="end"` sits it on its bottom edge (a column beside a list on M). Never space-between. */
export function Stack({
  gap,
  align = "stretch",
  justify = "start",
  grow,
  className = "",
  style,
  children,
}: {
  gap?: Gap;
  align?: Align;
  justify?: "start" | "center" | "end";
  grow?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const { size } = useFrame();
  return (
    <span
      className={`wf-stack ${grow ? "wf-grow" : ""} ${className}`}
      data-wf-stack=""
      style={{ gap: gap ?? BODY_GAP[size], alignItems: ALIGN[align], justifyContent: ALIGN[justify], ...style }}
    >
      {children}
    </span>
  );
}

const ALIGN: Record<Align, string> = { start: "flex-start", center: "center", end: "flex-end", baseline: "baseline", stretch: "stretch" };

/** A horizontal row. `between` pushes the last item to the right edge (label left, value right). */
export function Row({
  gap = 8,
  align = "center",
  between,
  grow,
  wrap,
  padX,
  padY,
  className = "",
  style,
  children,
}: {
  gap?: Gap;
  align?: Align;
  between?: boolean;
  grow?: boolean;
  wrap?: boolean;
  /** Inner padding from the gap scale (a list row's 4 above and below). */
  padX?: Gap;
  padY?: Gap;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <span
      className={`wf-row ${grow ? "wf-grow" : ""} ${className}`}
      data-wf-row=""
      style={{
        gap,
        alignItems: ALIGN[align],
        justifyContent: between ? "space-between" : undefined,
        flexWrap: wrap ? "wrap" : undefined,
        padding: padX || padY ? `${padY ?? 0}px ${padX ?? 0}px` : undefined,
        ...style,
      }}
    >
      {children}
    </span>
  );
}

/** Takes the rest of a row or stack (a chart beside a value, a bar between a label and a number). */
export function Grow({ children, className = "", style }: { children?: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <span className={`wf-grow wf-box ${className}`} style={style}>
      {children}
    </span>
  );
}

/* ---------- Text ---------- */

export type Tone = "primary" | "secondary" | "tertiary" | "up" | "down" | "warn" | "accent";

/** Figma Text styles: Title 14/18 semibold, Body 13/18, Label 12/16 medium, Caption 11/14 medium. */
export function Text({
  kind = "label",
  tone = "secondary",
  truncate,
  wrap,
  strike,
  className = "",
  children,
}: {
  kind?: "title" | "body" | "label" | "caption";
  tone?: Tone;
  truncate?: boolean;
  /** Allow it to wrap onto more lines (a sentence in a footer, a message). Default: one line. */
  wrap?: boolean;
  strike?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const text = useLiveText(children);
  return (
    <span className={`${kind === "body" ? "wf-body-text" : `wf-${kind}`} wf-text ${truncate ? "wf-trunc" : wrap ? "wf-wrap" : "wf-nowrap"} ${strike ? "line-through" : ""} ${className}`} data-tone={tone}>
      {text}
    </span>
  );
}

/** A Display/S 18 figure that is not the hero: a stat in a well, a name over a list. */
export function Small({ children, tone = "primary" }: { children?: ReactNode; tone?: Tone }) {
  const text = useLiveText(children);
  return (
    <span className="wf-d18 wf-text wf-nowrap" data-tone={tone}>
      {text}
    </span>
  );
}

/** Code text in JetBrains Mono. Only in frames with `code` (CODE_WIDGETS). */
export function Code({ size = "m", tone = "primary", children }: { size?: "xl" | "l" | "m" | "s"; tone?: Tone; children?: ReactNode }) {
  const { code } = useFrame();
  const { name } = useHost();
  if (!code) warn(`${name}: <Code> in a frame without \`code\``);
  return (
    <span className={`wf-code-${size} wf-text wf-nowrap`} data-tone={tone}>
      {children}
    </span>
  );
}

/* ---------- Heroes ---------- */

function heroClass(kind: HeroKind, size: WidgetSize) {
  const px = HERO_PX[kind][size];
  return px === 64 ? "wf-d64" : px === 48 ? "wf-d48" : px === 36 ? "wf-d36" : px === 26 ? "wf-d26" : "wf-d18";
}

/**
 * The value at the size's hero style: S and M Display/L 36, L Display/XL 48. `unit` rides its baseline 4 after it.
 * `proportional` (round 16, text slack): proportional figures instead of the default tabular ones, for a
 * reading that never ticks (a duration such as "5h 12m"), so it keeps room in the S column on machines
 * that render text wider. Never for a value that counts live (a timer): its digits would jump.
 */
export function Hero({
  children,
  unit,
  unitKind = "title",
  tone = "primary",
  proportional,
  hidden,
}: {
  children?: ReactNode;
  unit?: ReactNode;
  unitKind?: "title" | "label";
  tone?: Tone;
  proportional?: boolean;
  /** KD-467: keep the value's box but show nothing (a real clock until its time is read). */
  hidden?: boolean;
}) {
  const { size } = useFrame();
  const text = useLiveText(children);
  const style = proportional || hidden ? { ...(proportional ? { fontVariantNumeric: "proportional-nums" } : {}), ...(hidden ? { visibility: "hidden" as const } : {}) } : undefined;
  const v = (
    <span className={`${heroClass("value", size)} wf-text wf-nowrap`} data-wf-hero="value" data-tone={tone} style={style}>
      {text}
    </span>
  );
  if (!unit) return v;
  return (
    <span className="wf-row" style={{ gap: 4, alignItems: "baseline" }}>
      {v}
      <span className={`wf-${unitKind} wf-text wf-nowrap`} data-tone="secondary">
        {unit}
      </span>
    </span>
  );
}

/**
 * A value inside a ring: S and M 26, L 36 (a 36 value breaks the ring at S and M).
 * `time` (round 25): a clock time that Figma sets at Display/S 18 in the ring at every
 * size (the Focus timer's "18:24"; the rules: "a time like 18:24 that doesn't fit drops
 * to Display/S 18").
 */
export function RingValue({ children, time }: { children?: ReactNode; time?: boolean }) {
  const { size } = useFrame();
  const text = useLiveText(children);
  const kind: HeroKind = time ? "ringTime" : "ring";
  return (
    <span className={`${heroClass(kind, size)} wf-text wf-nowrap`} data-wf-hero={kind} data-tone="primary">
      {text}
    </span>
  );
}

/** A phrase as hero (three or more words, or two lines): S and M Display/S 18, L Display/M 26. */
export function HeroPhrase({ children, tone = "primary" }: { children?: ReactNode; tone?: Tone }) {
  const { size } = useFrame();
  const text = useLiveText(children);
  return (
    <span className={`${heroClass("phrase", size)} wf-text wf-wrap`} data-wf-hero="phrase" data-tone={tone}>
      {text}
    </span>
  );
}

function ExceptionHero({ kind, need, children, hidden }: { kind: HeroKind; need: Exception; children?: ReactNode; hidden?: boolean }) {
  const { size, exception } = useFrame();
  const { name } = useHost();
  if (exception !== need) warn(`${name}: <${kind}> needs exception="${need}"`);
  const text = useLiveText(children);
  return (
    <span className={`${heroClass(kind, size)} wf-text wf-nowrap`} data-wf-hero={kind} data-tone="primary" style={hidden ? { visibility: "hidden" } : undefined}>
      {text}
    </span>
  );
}

/** The time or date as the whole widget, Display/Hero 64 (Clock, Date, Analog and World clock). */
export const ClockHero = ({ children, hidden }: { children?: ReactNode; hidden?: boolean }) => (
  <ExceptionHero kind="clock" need="clock" hidden={hidden}>
    {children}
  </ExceptionHero>
);
/**
 * The Calculator's result: Display/XL 48 at every size. `fit` (round 16, faces C,
 * for a calculator people type into: the Home teaser's) steps a longer result down
 * the ramp so it keeps one line in the M column: 48 up to 4 characters, 36 up to
 * 6, 26 beyond. Catalogue faces never pass it.
 */
export const CalcResult = ({ children, fit }: { children?: ReactNode; fit?: string }) => {
  const step = fit === undefined || fit.length <= 4 ? "" : fit.length <= 6 ? "wf-d36" : "wf-d26";
  if (!step)
    return (
      <ExceptionHero kind="calc" need="calculator">
        {children}
      </ExceptionHero>
    );
  return (
    <span className={`${step} wf-text wf-nowrap`} data-wf-hero="calc" data-tone="primary">
      {children}
    </span>
  );
};
/** Word of the day, set as a type specimen. */
export const Specimen = ({ children }: { children?: ReactNode }) => (
  <ExceptionHero kind="specimen" need="specimen">
    {children}
  </ExceptionHero>
);
