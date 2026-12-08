"use client";

/**
 * The catalogue preview table: every catalogue name, its title-row icon (a
 * Fluent glyph, or the service's logo), and what its preview draws. Sample
 * numbers are made up and look it; live ones read the visitor's clock and
 * the New York weather. Round 16: widgets drawn on the WidgetFrame
 * (frame/faces) leave this table once migrated; hasMini counts them too.
 */

import {
  type FluentIcon,
  Emoji16Regular,
  ImageMultiple16Regular,
  QrCode20Regular,
  ArrowDownload16Regular,
  ArrowSwap16Regular,
  BatteryCheckmark20Regular,
  Calculator16Regular,
  ClipboardClock20Regular,
  DesktopPulse16Regular,
  Eyedropper16Regular,
  Headphones16Regular,
  Hourglass16Regular,
  Note16Regular,
  Router20Regular,
  ShiftsActivity16Regular,
  Storage16Regular,
  TaskListSquareLtr16Regular,
  Timer16Regular,
} from "@fluentui/react-icons";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import { useAAAccent } from "@/components/widgets/ui";
import { FrameIcon, hasFace } from "@/components/widgets/frame/FrameFace";
import { figFor, figIcon } from "./fig15";
import {
  ConvKind,
  ListKind,
  MeterKind,
  NoteKind,
  UpDown,
  type Detail,
} from "./kinds";
import { zOf, type MiniSize, type Z } from "./parts";
import {
  Calc,
  Picker,
} from "./rich";
import { Tool, type ToolId } from "./tool";

type Mini =
  | { k: "calc" | "picker"; seed?: number; focus?: boolean; home?: boolean }
  | { k: "meter"; p: number; v: string; s?: string; d?: Detail }
  | { k: "list"; items: string[]; check?: boolean; r?: string[]; v?: string; s?: string }
  | { k: "updown"; v: string; s: string }
  | { k: "conv"; v: string; s: string; a?: string; b?: string; d?: Detail }
  | { k: "note"; v: string; more?: string[] }
  | { k: "tool"; id: ToolId }
  /** Drawn from the Figma Widgets page in ./fig.tsx. */
  | { k: "fig" };

/** The title-row icon: a Fluent glyph, or a service's logo where the widget names one. */
type TitleIcon = FluentIcon | ((p: { className?: string; "aria-hidden"?: boolean }) => ReactNode);

export const SPEC: Record<string, [TitleIcon, Mini]> = {
  // Builders: sample numbers, real service logos.
  // Grok Build was Cursor (renamed 30 Nov 2026) and keeps the Cursor logo.
  // Added 7 Dec outside Builders, all coming soon.
  "Photo frame": [ImageMultiple16Regular, { k: "fig" }],
  Downloads: [ArrowDownload16Regular, { k: "fig" }],
  Emoji: [Emoji16Regular, { k: "fig" }],
  "QR code": [QrCode20Regular, { k: "fig" }],
  // Utilities: everyday tools.
  "Clipboard history": [ClipboardClock20Regular, { k: "tool", id: "clip" }],
  "Screen time": [ShiftsActivity16Regular, { k: "tool", id: "screen" }],
  "Keep awake": [DesktopPulse16Regular, { k: "tool", id: "awake" }],
  "Timer": [Hourglass16Regular, { k: "tool", id: "timer" }],
  "Stopwatch": [Timer16Regular, { k: "tool", id: "stopwatch" }],
  "To-dos": [TaskListSquareLtr16Regular, { k: "list", items: ["Send invoice", "Ship v1.2", "Call Sami", "Book dentist", "Renew domain", "Back up photos"], check: true, v: "5 left", s: "1 done today" }],
  "Quick note": [Note16Regular, { k: "note", v: "Buy filters, ask about the 3rd PC", more: ["Filters: 2 of the 62 mm", "Licence covers 3 PCs, check the laptop", "Return the HDMI cable"] }],
  "Calculator": [Calculator16Regular, { k: "calc" }],
  "Unit converter": [ArrowSwap16Regular, { k: "conv", v: "10 mi", s: "16.1 km", a: "Miles", b: "Kilometres", d: [["1 kg", "2.2 lb"], ["20 °C", "68 °F"], ["1 cup", "240 ml"]] }],
  "Colour picker": [Eyedropper16Regular, { k: "picker" }],
  "Network speed": [Router20Regular, { k: "updown", v: "105", s: "12" }],
  "Disk space": [Storage16Regular, { k: "meter", p: 0.59, v: "412 GB", s: "free of 1 TB on C:", d: [["Apps", "210 GB"], ["Photos", "148 GB"], ["Other", "230 GB"]] }],
  "Battery health": [BatteryCheckmark20Regular, { k: "tool", id: "health" }],
  "Headphone battery": [Headphones16Regular, { k: "tool", id: "buds" }],
};

function Body({ m, z }: { m: Mini; z: Z }): ReactNode {
  switch (m.k) {
    case "meter":
      return <MeterKind p={m.p} v={m.v} s={m.s} d={m.d} z={z} />;
    case "list":
      return <ListKind items={m.items} check={m.check} r={m.r} v={m.v} s={m.s} z={z} />;
    case "updown":
      return <UpDown v={m.v} s={m.s} z={z} />;
    case "conv":
      return <ConvKind v={m.v} s={m.s} a={m.a} b={m.b} d={m.d} z={z} />;
    case "note":
      return <NoteKind v={m.v} more={m.more} z={z} />;
    case "calc":
      return <Calc z={z} />;
    case "picker":
      return <Picker z={z} />;
    case "tool":
      return <Tool id={m.id} z={z} />;
    case "fig":
      return null;
  }
}

/** The widget's own icon, for the preview's title row (the Figma face's icon where it sets one). */
export function MiniIcon({ name, className, z }: { name: string; className?: string; z?: Z }) {
  if (hasFace(name)) return <FrameIcon name={name} className={className} />;
  const own = figIcon(name, z);
  if (typeof own === "string") return <BrandLogo brand={own} className={className} />;
  const Icon = own ?? SPEC[name]?.[0];
  // The icon is a module-level component looked up by name, not one made during render.
  // eslint-disable-next-line react-hooks/static-components
  return Icon ? <Icon className={className} aria-hidden /> : null;
}

/**
 * The preview contents for one catalogue widget at a size. The wrapper maps
 * the preview's ink to the page's (or to --wq-ink where a wall sets it) and
 * fills the body box the tile gives it.
 */
export function MiniBody({ name, z }: { name: string; z: MiniSize }) {
  const accent = useAAAccent();
  const spec = SPEC[name];
  if (!spec) return null;
  const size = zOf(z);
  const fig = figFor(name, size);
  if (fig)
    return (
      <div className="wq-mini fg-body flex h-full w-full min-w-0 flex-col" data-z={size} style={accent}>
        {fig.body(size)}
      </div>
    );
  return (
    <div className={`wq-mini flex w-full min-w-0 flex-col ${size === "l" ? "h-full" : "justify-center"}`} data-z={size} style={accent}>
      <Body m={spec[1]} z={size} />
    </div>
  );
}

/** Every catalogue name must have a preview. */
export function hasMini(name: string) {
  return name in SPEC || hasFace(name);
}
