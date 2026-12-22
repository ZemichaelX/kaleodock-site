"use client";

/**
 * Creative on the WidgetFrame (round 16). Figma Widgets page, section Creative
 * (259:24784), the "X - variants" frames, Size S, M, L in Clear Light and Dark.
 *
 * Spec over Figma, noted at each face: Screen recorder M gets the header Figma
 * leaves out; Reference image L keeps one icon button on the right (Figma two);
 * Contrast checker L lists its four pairs from the top instead of pinning the
 * last one to the bottom; stat wells pad 12 all round. Export progress names the
 * file type with a glyph where Figma shows the Figma logo (no mark in
 * public/logos). Sample data: the Fieldnote brand; the sample moment is
 * Sat 5 Dec 2026, 21:27.
 */

import { KitArrowLeftRight16 } from "@/components/icons/kitset/KitArrowLeftRight16";
import { KitArrowLeftRight20 } from "@/components/icons/kitset/KitArrowLeftRight20";
import { KitCopy16 } from "@/components/icons/kitset/KitCopy16";
import { KitEdit16 } from "@/components/icons/kitset/KitEdit16";
import { KitEdit20 } from "@/components/icons/kitset/KitEdit20";
import { KitExchange16 } from "@/components/icons/kitset/KitExchange16";
import { KitEye16 } from "@/components/icons/kitset/KitEye16";
import { KitEye20 } from "@/components/icons/kitset/KitEye20";
import { KitFilePdf20 } from "@/components/icons/kitset/KitFilePdf20";
import { KitFolderOpen16 } from "@/components/icons/kitset/KitFolderOpen16";
import { KitHistory16 } from "@/components/icons/kitset/KitHistory16";
import { KitImage16 } from "@/components/icons/kitset/KitImage16";
import { KitImage20 } from "@/components/icons/kitset/KitImage20";
import { KitPalette16 } from "@/components/icons/kitset/KitPalette16";
import { KitPalette20 } from "@/components/icons/kitset/KitPalette20";
import { KitPin16 } from "@/components/icons/kitset/KitPin16";
import { KitRecord16 } from "@/components/icons/kitset/KitRecord16";
import { KitRecord20 } from "@/components/icons/kitset/KitRecord20";
import { KitTimer16 } from "@/components/icons/kitset/KitTimer16";
import { KitUpload16 } from "@/components/icons/kitset/KitUpload16";
import { KitUpload20 } from "@/components/icons/kitset/KitUpload20";
import { KitVideo16 } from "@/components/icons/kitset/KitVideo16";
import { KitVideo20 } from "@/components/icons/kitset/KitVideo20";
import { useId, type ReactNode } from "react";
import { Area, Button, Chip, IconButton, KeyCap, Meter, Thumb, Well } from "../parts";
import { Grow, Hero, HeroPhrase, Row, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize } from "../WidgetFrame";

type V = { size: WidgetSize };

/* ---------- Palette (261:25704) ---------- */

const BRAND: [string, string][] = [
  ["Ink", "#1F3A5F"],
  ["Rust", "#C2562A"],
  ["Sand", "#E9B872"],
  ["Sage", "#8FB3A5"],
  ["Paper", "#F4EFE6"],
];

/** A colour chip: the colour with a hairline. `share` splits a row's width; without `w` it fills its column. */
function Chip2({ c, w, h, r = 8, share }: { c: string; w?: number; h: number; r?: number; share?: boolean }) {
  return <span className={`wf-swatch ${share ? "wf-grow" : ""}`} style={{ width: share ? undefined : (w ?? "100%"), height: h, background: c, borderRadius: r }} aria-hidden />;
}

function Palette({ size }: V) {
  const icon = <KitPalette16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Palette"
        footer={<Text tone="primary">Fieldnote brand</Text>}
      >
        <Row gap={4}>
          {BRAND.map(([n, c]) => (
            <Chip2 key={n} c={c} h={52} r={8} share />
          ))}
        </Row>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Fieldnote brand" chip={<Chip>5 colours</Chip>} footer={<Text>Ink on Paper 10.0:1, AAA</Text>}>
        <Row gap={8} align="start">
          {BRAND.map(([n, c]) => (
            <Stack key={n} gap={4} grow>
              <Chip2 c={c} h={44} r={12} />
              <Text kind="caption">{c.slice(1)}</Text>
            </Stack>
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Fieldnote brand"
      chip={<Button icon={<KitCopy16 />}>Copy all</Button>}
      footer={
        <Text kind="caption" wrap>
          Ink on Paper 10.0:1 AAA. Rust on Paper 3.9:1, large text only
        </Text>
      }
      gap={8}
    >
      {BRAND.map(([n, c]) => (
        <Row key={n} gap={12}>
          <Chip2 c={c} w={36} h={36} r={8} />
          <Stack gap={0} grow>
            <Text kind="title" tone="primary">
              {n}
            </Text>
            <Text kind="caption">{c}</Text>
          </Stack>
          <KitCopy16 className="wf-check" />
        </Row>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Export progress (261:26349) ---------- */

// 2026-12-22 (owner): an export shows the file being written (name, size so far, speed), then
// Done with Open folder. No percentage, page count or time left. Sample numbers; to match Figma
// when Design reports.
type Job = { icon: ReactNode; name: string; right: string; done?: boolean; meta: string };

function JobRow({ j, compact }: { j: Job; compact?: boolean }) {
  return (
    <Row gap={12} align="start">
      {j.icon}
      <Stack gap={4} grow>
        <Row between>
          <Text kind="title" tone="primary">
            {j.name}
          </Text>
          <Text tone={j.done ? "up" : "secondary"}>{j.right}</Text>
        </Row>
        <Text kind={compact ? "caption" : "label"}>{j.meta}</Text>
      </Stack>
    </Row>
  );
}

const pdf = <KitFilePdf20 className="wf-check" style={{ width: 20, height: 20 }} />;
const img = <KitImage20 className="wf-check" style={{ width: 20, height: 20 }} />;
const WRITING: Job = { icon: pdf, name: "Pitch deck.pdf", right: "Writing", meta: "12.4 MB so far, 2.1 MB/s" };

function ExportProgress({ size }: V) {
  const icon = <KitUpload16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Export"
        footer={
          <Stack gap={4} grow>
            <Text tone="primary">Pitch deck.pdf</Text>
            <Text kind="caption">2.1 MB/s</Text>
          </Stack>
        }
      >
        <Hero unit="MB">12.4</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Exporting"
        chip={<Text>2.1 MB/s</Text>}
        footer={
          <Row gap={4}>
            <KitHistory16 className="wf-check" />
            <Text>Started 21:26, 3 exports today</Text>
          </Row>
        }
      >
        <JobRow j={WRITING} compact />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Exports" chip={<Chip>3 today</Chip>} footer={<Button full icon={<KitFolderOpen16 />}>Open folder</Button>}>
      <JobRow j={WRITING} compact />
      <JobRow j={{ icon: img, name: "Icons, 48 SVG", right: "Done", done: true, meta: "1.2 MB, done 20:52" }} compact />
      <JobRow j={{ icon: img, name: "Moodboard v2.png", right: "Done", done: true, meta: "8.6 MB, done 20:48" }} compact />
    </WidgetFrame>
  );
}

/* ---------- Reference image (261:26726) ---------- */

const REF = "/painted/nature/03-thumb.webp";

function ReferenceImage({ size }: V) {
  const icon = <KitImage16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Reference">
        <Thumb src={REF} grow radius={8} />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Reference">
        <Row gap={12} align="stretch" grow>
          <Thumb src={REF} square radius={12} />
          <Stack gap={8} align="start" grow>
            <Stack gap={4}>
              <Text kind="title" tone="primary">
                Moodboard v2
              </Text>
              <Text tone="primary">Pinned on top, 80%</Text>
            </Stack>
            <Meter p={0.8} />
            <KeyCap>Ctrl + Alt + R</KeyCap>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Reference, on top"
      chip={
        <IconButton>
          <KitPin16 />
        </IconButton>
      }
      footer={
        <Row between grow>
          <Text tone="primary">Opacity 80%</Text>
          <Text tone="primary">Click-through on</Text>
        </Row>
      }
    >
      <Thumb src={REF.replace("-thumb", "")} grow radius={12} />
    </WidgetFrame>
  );
}

/* ---------- Ruler (261:27626) ---------- */

/** Ruler ticks across the width: a short tick every 8 px, a tall one every 40. */
function Ticks() {
  const id = useId().replace(/:/g, "");
  return (
    <span className="wf-chart" style={{ height: 14 }} aria-hidden>
      <svg width="100%" height="14">
        <defs>
          <pattern id={`${id}-minor`} width="8" height="14" patternUnits="userSpaceOnUse">
            <rect x="0" y="9" width="1" height="5" fill="var(--wf-ink-3)" />
          </pattern>
          <pattern id={`${id}-major`} width="40" height="14" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="1" height="14" fill="var(--wf-ink)" />
          </pattern>
        </defs>
        <rect width="100%" height="14" fill={`url(#${id}-minor)`} />
        <rect width="100%" height="14" fill={`url(#${id}-major)`} />
      </svg>
    </span>
  );
}

function Ruler({ size }: V) {
  const icon = <KitArrowLeftRight16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Ruler" footer={<Ticks />}>
        <Hero unit="px" unitKind="label">
          344
        </Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Ruler" chip={<KeyCap>Ctrl + Alt + M</KeyCap>} footer={<Ticks />}>
        <Hero unit="px" unitKind="label">
          344 x 164
        </Hero>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Ruler" chip={<KeyCap>Ctrl + Alt + M</KeyCap>}>
      <Hero unit="px" unitKind="label">
        344 x 164
      </Hero>
      <span className="wf-well" style={{ height: 96, borderRadius: 12, border: "1.5px dashed var(--wf-mark)" }} aria-hidden />
      <Row gap={8} align="stretch">
        {[
          ["Width", "344"],
          ["Height", "164"],
          ["Ratio", "2.1:1"],
        ].map(([k, v]) => (
          <Well key={k} pad={12} gap={4} grow>
            <Text>{k}</Text>
            <Small>{v}</Small>
          </Well>
        ))}
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Contrast checker (261:28116) ---------- */

const PAPER = "#F4EFE6";
const INK = "#1F3A5F";

/** The pair as a sample: Fieldnote ink on paper. */
function Sample({ children, w }: { children: ReactNode; w?: number }) {
  return (
    <span className="wf-well is-center" style={{ width: w ?? "100%", height: 36, borderRadius: 8, background: PAPER }} aria-hidden>
      <span className="wf-d18 wf-text wf-nowrap" style={{ color: INK }}>
        {children}
      </span>
    </span>
  );
}

function Contrast({ size }: V) {
  const icon = <KitEye16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Contrast" footer={<Chip tone="success">AAA</Chip>}>
        <Hero unit=":1" unitKind="label">
          10.0
        </Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Contrast" chip={<Chip tone="success">AAA</Chip>} footer={<Text kind="caption">Rust on Paper 3.9:1, large text only</Text>}>
        <Row gap={16}>
          <Sample w={96}>Aa</Sample>
          <Stack gap={4}>
            <Hero unit=":1" unitKind="label">
              10.0
            </Hero>
            <Text>Ink on Paper</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  const pairs: [string, string, string, boolean][] = [
    ["Ink on Paper", INK, "10.0:1", true],
    ["Rust on Paper", "#C2562A", "3.9:1", false],
    ["Sand on Ink", "#C2562A", "6.3:1", false],
    ["Sage on Ink", "#C2562A", "5.0:1", false],
  ];
  return (
    <WidgetFrame size="L" icon={icon} title="Contrast" chip={<Button icon={<KitExchange16 />}>Swap</Button>}>
      <Sample>Ink on Paper</Sample>
      <Stack gap={8}>
        {pairs.map(([k, c, v, aaa]) => (
          <Row key={k} gap={8}>
            <span className="wf-swatch" style={{ width: 20, height: 20, background: c, borderRadius: 4 }} aria-hidden />
            <Grow>
              <Text tone="primary">{k}</Text>
            </Grow>
            <Text kind="title" tone="primary">
              {v}
            </Text>
            {aaa ? <Chip tone="success">AAA</Chip> : <Chip tone="warning">Large text only</Chip>}
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Render queue (261:28307) ---------- */

type Render = { name: string; right: string; p: number; meta: string };
function RenderRow({ r }: { r: Render }) {
  return (
    <Stack gap={4}>
      <Row between>
        <Text kind="title" tone="primary">
          {r.name}
        </Text>
        <Text>{r.right}</Text>
      </Row>
      <Meter p={r.p} />
      <Text tone="primary">{r.meta}</Text>
    </Stack>
  );
}

function RenderQueue({ size }: V) {
  const icon = <KitVideo16 />;
  const first = { name: "Desk tour, 1080p", right: "38%", p: 0.38, meta: "About 6 min left" };
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Render" footer={<Text tone="primary">Next: Intro cut, 4K</Text>}>
        <Hero unit="in queue">2</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Render queue" chip={<Text>2 waiting</Text>} footer={<Text tone="primary">Then Intro cut, 4K and Shorts export</Text>}>
        <RenderRow r={first} />
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Render queue"
      chip={<Chip>3 jobs</Chip>}
      gap={16}
      footer={
        <Row gap={4}>
          <KitTimer16 className="wf-check" />
          <Text tone="primary">All 3 done around 22:05</Text>
        </Row>
      }
    >
      <RenderRow r={first} />
      <RenderRow r={{ name: "Intro cut, 4K", right: "Queued", p: 0, meta: "Waiting" }} />
      <RenderRow r={{ name: "Shorts export, 9:16", right: "Queued", p: 0, meta: "Waiting" }} />
    </WidgetFrame>
  );
}

/* ---------- Font preview (261:28432) ---------- */

function FontPreview({ size }: V) {
  const icon = <KitEdit16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Font"
        footer={
          <Text kind="title" tone="primary">
            Funnel Display
          </Text>
        }
      >
        <Hero>Aa</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Funnel Display" chip={<Chip>Medium</Chip>} footer={<Text kind="caption">Also installed: Funnel Sans, JetBrains Mono</Text>}>
        <Stack gap={4}>
          <HeroPhrase>Quiet mornings, loud ideas.</HeroPhrase>
          <Text>Installed, 6 weights</Text>
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Font preview" chip={<Chip>24 installed</Chip>} footer={<Text kind="caption">24 installed, 3 used in Fieldnote brand</Text>}>
      <HeroPhrase>Pack my box with five dozen jugs.</HeroPhrase>
      <Stack gap={8}>
        {[
          ["Funnel Display", "Headings, 6 weights"],
          ["Funnel Sans", "Body, 6 weights"],
          ["JetBrains Mono", "Code, 8 weights"],
        ].map(([k, v]) => (
          <Row key={k} between>
            <Text kind="title" tone="primary">
              {k}
            </Text>
            <Text kind="caption">{v}</Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Pen pressure (261:28585) ---------- */

const PRESSURE = [0.05, 0.22, 0.46, 0.68, 0.78, 0.76, 0.62, 0.4, 0.26, 0.36, 0.62, 0.86, 0.82, 0.62];

function PenPressure({ size }: V) {
  const icon = <KitEdit16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Pen" footer={<Meter p={0.62} />}>
        <Hero unit="%">62</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Pen tablet" chip={<Chip tone="success">Connected</Chip>} footer={<Text tone="primary">Pressure 62%, tilt 18°</Text>}>
        <Area pts={PRESSURE} />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Pen tablet" chip={<Chip tone="success">Connected</Chip>}>
      <Hero unit="% pressure">62</Hero>
      <Area pts={PRESSURE} h={76} />
      <Row gap={8} align="stretch">
        {[
          ["Tilt", "18°"],
          ["Battery", "80%"],
          ["Curve", "Soft"],
        ].map(([k, v]) => (
          <Well key={k} pad={12} gap={4} grow>
            <Text>{k}</Text>
            <Small>{v}</Small>
          </Well>
        ))}
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Screen recorder (261:28715) ---------- */

const SHOT = "/painted/nature/01-thumb.webp";

function ScreenRecorder({ size }: V) {
  const icon = <KitRecord16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Record" footer={<KeyCap>Win + Alt + R</KeyCap>}>
        <Hero>0:00</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    // Figma's M has no header; the spec pins one to the top of every face.
    return (
      <WidgetFrame size="M" icon={icon} title="Screen recorder" chip={<KeyCap>Win + Alt + R</KeyCap>}>
        <Row gap={16} align="stretch" grow>
          <Thumb src={SHOT} square radius={12} />
          <Stack gap={8} grow>
            <Text tone="primary">Whole screen, with mic</Text>
            <Button accent icon={<KitRecord16 />}>
              Record
            </Button>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Screen recorder"
      chip={<KeyCap>Win + Alt + R</KeyCap>}
      footer={
        <Button full accent icon={<KitRecord16 />}>
          Start recording
        </Button>
      }
    >
      <Thumb src={SHOT.replace("-thumb", "")} grow radius={12} />
      <Row between>
        <Text tone="primary">Area: whole screen</Text>
        <Text tone="primary">Mic on</Text>
      </Row>
    </WidgetFrame>
  );
}

export const CREATIVE: Record<string, Face> = {
  Palette: { icon: KitPalette16, icon20: KitPalette20, View: Palette },
  "Export progress": { icon: KitUpload16, icon20: KitUpload20, View: ExportProgress },
  "Reference image": { icon: KitImage16, icon20: KitImage20, View: ReferenceImage },
  Ruler: { icon: KitArrowLeftRight16, icon20: KitArrowLeftRight20, View: Ruler },
  "Contrast checker": { icon: KitEye16, icon20: KitEye20, View: Contrast },
  "Render queue": { icon: KitVideo16, icon20: KitVideo20, View: RenderQueue },
  "Font preview": { icon: KitEdit16, icon20: KitEdit20, View: FontPreview },
  "Pen pressure": { icon: KitEdit16, icon20: KitEdit20, View: PenPressure },
  "Screen recorder": { icon: KitRecord16, icon20: KitRecord20, View: ScreenRecorder },
};
