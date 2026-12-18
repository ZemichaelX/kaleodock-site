"use client";

/**
 * Code on the WidgetFrame (round 16). Figma Widgets page, section Code
 * (267:26560), the "X - variants" frames, Size S, M, L in Clear Light and Dark.
 * All ten are code widgets: branch names, ports, hashes, JSON, Base64, terminal
 * lines and regex set in JetBrains Mono through <Code> (owner, round 18); labels,
 * counts and sentences stay in Funnel Sans as in Figma.
 *
 * Spec over Figma, noted at the face: Colour codes is titled by its catalogue
 * name (Figma's header reads "Colour picker", the Utilities widget's name);
 * Base64 S sets the decoded text at code M so it holds one line. Sample project:
 * fieldnote-web; the sample moment is Sat 5 Dec 2026, 21:27.
 */

import { KitAsterisk16 } from "@/components/icons/kitset/KitAsterisk16";
import { KitAsterisk20 } from "@/components/icons/kitset/KitAsterisk20";
import { KitBraces16 } from "@/components/icons/kitset/KitBraces16";
import { KitBraces20 } from "@/components/icons/kitset/KitBraces20";
import { KitBranch16 } from "@/components/icons/kitset/KitBranch16";
import { KitBranch20 } from "@/components/icons/kitset/KitBranch20";
import { KitCheck16 } from "@/components/icons/kitset/KitCheck16";
import { KitCheckCircle16 } from "@/components/icons/kitset/KitCheckCircle16";
import { KitCheckCircle20 } from "@/components/icons/kitset/KitCheckCircle20";
import { KitClose16 } from "@/components/icons/kitset/KitClose16";
import { KitCopy16 } from "@/components/icons/kitset/KitCopy16";
import { KitExchange16 } from "@/components/icons/kitset/KitExchange16";
import { KitExchange20 } from "@/components/icons/kitset/KitExchange20";
import { KitEyedropper16 } from "@/components/icons/kitset/KitEyedropper16";
import { KitFile16 } from "@/components/icons/kitset/KitFile16";
import { KitGlobe16 } from "@/components/icons/kitset/KitGlobe16";
import { KitHistory16 } from "@/components/icons/kitset/KitHistory16";
import { KitKey16 } from "@/components/icons/kitset/KitKey16";
import { KitKey20 } from "@/components/icons/kitset/KitKey20";
import { KitPalette16 } from "@/components/icons/kitset/KitPalette16";
import { KitPalette20 } from "@/components/icons/kitset/KitPalette20";
import { KitPlugConnect16 } from "@/components/icons/kitset/KitPlugConnect16";
import { KitPlugConnect20 } from "@/components/icons/kitset/KitPlugConnect20";
import { KitPullRequest16 } from "@/components/icons/kitset/KitPullRequest16";
import { KitPullRequest20 } from "@/components/icons/kitset/KitPullRequest20";
import { KitRefresh16 } from "@/components/icons/kitset/KitRefresh16";
import { KitShieldCheck16 } from "@/components/icons/kitset/KitShieldCheck16";
import { KitTerminal16 } from "@/components/icons/kitset/KitTerminal16";
import { KitTerminal20 } from "@/components/icons/kitset/KitTerminal20";
import type { ReactNode } from "react";
import { Bars, Button, Chip, IconButton, KeyCap, Segmented, Well } from "../parts";
import { Code, Grow, Hero, Row, Small, Stack, Text, WidgetFrame, type Face, type Tone, type WidgetSize } from "../WidgetFrame";

type V = { size: WidgetSize };
type Seg = string | [string, Tone];

/** Leading spaces kept (a flex item drops them otherwise). */
const keep = (t: string) => t.replace(/^ +/, (m) => "\u00a0".repeat(m.length)).replace(/ +$/, (m) => "\u00a0".repeat(m.length));

/** One line of code in runs of colour. */
function Ln({ segs, size = "m" }: { segs: Seg[]; size?: "xl" | "l" | "m" | "s" }) {
  return (
    <Row gap={0} align="baseline">
      {segs.map((s, i) => {
        const [t, tone] = typeof s === "string" ? [s, "primary" as Tone] : s;
        return (
          <Code key={i} size={size} tone={tone}>
            {keep(t)}
          </Code>
        );
      })}
    </Row>
  );
}

/** A match in a test string: the accent, underlined. */
function Match({ children }: { children: ReactNode }) {
  return (
    <span className="wf-code-m wf-text wf-nowrap underline underline-offset-2" data-tone="accent">
      {children}
    </span>
  );
}

/* ---------- Git branch (268:27002) ---------- */

function GitBranch({ size }: V) {
  const icon = <KitBranch16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Branch" code footer={<Text tone="primary">fieldnote-web</Text>}>
        <Stack gap={8} align="start">
          <Small>feat/search</Small>
          <Chip tone="up">2 ahead</Chip>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="fieldnote-web" code chip={<Chip icon={<KitFile16 />}>3 changed</Chip>}>
        <Hero>feat/search</Hero>
        <Row gap={8} align="stretch">
          {[
            ["Ahead", "2"],
            ["Behind", "0"],
            ["Commit", "21:15"],
          ].map(([k, v]) => (
            <Well key={k} pad={12} padY={8} gap={4} grow>
              <Text>{k}</Text>
              <Small>{v}</Small>
            </Well>
          ))}
        </Row>
      </WidgetFrame>
    );
  const files: [string, string, string?][] = [
    ["src/search/rank.ts", "+42", "−8"],
    ["src/search/results.tsx", "+118"],
    ["README.md", "+6", "−2"],
  ];
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="fieldnote-web"
      code
      chip={
        <IconButton>
          <KitCopy16 />
        </IconButton>
      }
    >
      <Stack gap={4}>
        <Hero>feat/search</Hero>
        <Text tone="primary">From main, 2 ahead, 0 behind</Text>
      </Stack>
      <Stack gap={8}>
        {files.map(([f, add, del]) => (
          <Row key={f} gap={8}>
            <Grow>
              <Code size="m">{f}</Code>
            </Grow>
            <Row gap={4}>
              <Text tone="up">{add}</Text>
              {del && <Text tone="down">{del}</Text>}
            </Row>
          </Row>
        ))}
      </Stack>
      <Well pad={12} gap={0}>
        <Text kind="title" tone="primary">
          Add result ranking
        </Text>
        <Text kind="caption">Last commit by you, 21:15</Text>
      </Well>
    </WidgetFrame>
  );
}

/* ---------- Build status (268:27724) ---------- */

const LAST10 = [1, 1, 1, 0, 1, 1, 1, 1, 1, 1];
function History10() {
  return <Bars v={LAST10.map(() => 1)} h={12} hi={null} radius={4} tones={(i) => (LAST10[i] ? "var(--wf-up)" : "var(--wf-down)")} />;
}

function BuildStatus({ size }: V) {
  const icon = <KitCheckCircle16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Build" code footer={<Text tone="primary">Build 212, 1m 48s</Text>}>
        <Small tone="up">Passing</Small>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="fieldnote-web"
        code
        chip={<Chip tone="success">Passing</Chip>}
        footer={
          <Stack gap={4} grow>
            <Text kind="caption">Last 10 builds</Text>
            <History10 />
          </Stack>
        }
      >
        <Stack gap={4}>
          <Text kind="title" tone="primary">
            Build 212 on feat/search
          </Text>
          <Text>Lint, types and 128 tests in 1m 48s</Text>
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="fieldnote-web"
      code
      chip={<Chip tone="success">Passing</Chip>}
      footer={
        <Row gap={4}>
          <KitHistory16 className="wf-check" />
          <Text tone="primary">Last failure: build 205, Thursday</Text>
        </Row>
      }
    >
      <Stack gap={4}>
        <Hero>Build 212</Hero>
        <Text tone="primary">feat/search, started 21:23</Text>
      </Stack>
      <Stack gap={8}>
        {[
          ["Install", "22s"],
          ["Lint", "9s"],
          ["Type check", "31s"],
          ["Tests, 128 passed", "46s"],
        ].map(([k, v]) => (
          <Row key={k} gap={8}>
            <KitCheckCircle16 className="wf-check" style={{ color: "var(--wf-up)" }} />
            <Grow>
              <Text tone="primary">{k}</Text>
            </Grow>
            <Text tone="primary">{v}</Text>
          </Row>
        ))}
      </Stack>
      <Stack gap={4}>
        <Row between>
          <Text kind="caption">Last 10 builds</Text>
          <Text kind="caption">Total 1m 48s</Text>
        </Row>
        <History10 />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Port monitor (268:28372) ---------- */

const PORTS: [string, string, string][] = [
  [":3000", "node, next dev", "PID 18244"],
  [":5173", "node, vite", "PID 18310"],
  [":5432", "postgres", "PID 4120"],
  [":6379", "redis-server", "PID 4388"],
];

function PortMonitor({ size }: V) {
  const icon = <KitPlugConnect16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Ports"
        code
        footer={
          <Row gap={8} wrap>
            {PORTS.map(([p]) => (
              <Code key={p} size="s" tone="secondary">
                {p}
              </Code>
            ))}
          </Row>
        }
      >
        <Hero unit="listening">4</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Listening ports" code chip={<Chip>4 open</Chip>} gap={4}>
        {PORTS.map(([p, n]) => (
          <Row key={p} between>
            <Code size="l">{p}</Code>
            <Text tone="primary">{n}</Text>
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Listening ports" code chip={<Chip>4 open</Chip>} footer={<Text>Stop asks first, then closes the process.</Text>}>
      <Stack gap={12}>
        {PORTS.map(([p, n, pid]) => (
          <Row key={p} gap={16}>
            <span style={{ width: 60 }}>
              <Code size="xl">{p}</Code>
            </span>
            <Stack gap={0} grow>
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text kind="caption">{pid}</Text>
            </Stack>
            <IconButton>
              <KitClose16 />
            </IconButton>
          </Row>
        ))}
      </Stack>
      <Text tone="primary">Common ports free: :8080, :8000</Text>
    </WidgetFrame>
  );
}

/* ---------- JSON formatter (268:28817) ---------- */

const KEY = (k: string): Seg => [`"${k}"`, "accent"];
const STR = (v: string): Seg => [`"${v}"`, "up"];

function JsonFormatter({ size }: V) {
  const icon = <KitBraces16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="JSON" code>
        <span className="wf-well is-center" style={{ width: 64, height: 64, borderRadius: 999 }}>
          <Row gap={4}>
            <KitCheck16 className="wf-check" style={{ width: 12, height: 12, color: "var(--wf-up)" }} />
            <Text tone="up">Valid</Text>
          </Row>
        </span>
        <Stack gap={0}>
          <Text kind="title" tone="primary">
            6 keys, 139 B
          </Text>
          <Text kind="caption">From clipboard</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="JSON formatter" code chip={<Chip tone="success">Valid</Chip>}>
        <Well pad={12} gap={0}>
          <Ln segs={["{"]} />
          <Ln segs={["  ", KEY("name"), ": ", STR("fieldnote-web"), ","]} />
          <Ln segs={["  ", KEY("version"), ": ", STR("2.4.0"), ","]} />
          <Ln segs={["  + 4 more keys"]} />
        </Well>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="JSON formatter"
      code
      chip={<Segmented items={["Format", "Minify"]} />}
      footer={
        <Row between grow>
          <Text tone="primary">6 keys, 139 B, from clipboard</Text>
          <Button accent icon={<KitCopy16 />}>
            Copy
          </Button>
        </Row>
      }
    >
      <Well pad={12} gap={0} grow>
        <Ln segs={["{"]} />
        <Ln segs={["  ", KEY("name"), ": ", STR("fieldnote-web"), ","]} />
        <Ln segs={["  ", KEY("version"), ": ", STR("2.4.0"), ","]} />
        <Ln segs={["  ", KEY("private"), ": ", ["true", "accent"], ","]} />
        <Ln segs={["  ", KEY("scripts"), ": {"]} />
        <Ln segs={["    ", KEY("dev"), ": ", STR("next dev"), ","]} />
        <Ln segs={["    ", KEY("build"), ": ", STR("next build")]} />
        <Ln segs={["  }"]} />
        <Ln segs={["}"]} />
      </Well>
    </WidgetFrame>
  );
}

/* ---------- Colour codes (272:27726) ---------- */

const RUST = "#C2562A";
function Block({ h, w }: { h?: number; w?: number }) {
  return <span className={`wf-swatch ${h ? "" : "wf-grow"}`} style={{ height: h ?? "100%", width: w, aspectRatio: h ? undefined : "1", background: RUST, borderRadius: 12 }} aria-hidden />;
}
const CODES: [string, string][] = [
  ["HEX", "#C2562A"],
  ["RGB", "194, 86, 42"],
  ["HSL", "17, 64%, 46%"],
];
function CodeRows({ big }: { big?: boolean }) {
  return (
    <Stack gap={big ? 12 : 8}>
      {CODES.map(([k, v]) => (
        <Row key={k} gap={8}>
          <span style={{ width: 32 }}>
            <Text kind="caption">{k}</Text>
          </span>
          <Grow>
            <Code size="l">{v}</Code>
          </Grow>
          <KitCopy16 className="wf-check" />
        </Row>
      ))}
    </Stack>
  );
}

function ColourCodes({ size }: V) {
  const icon = <KitPalette16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Colour codes" code>
        <Block h={52} />
        <Stack gap={0}>
          <Code size="xl">#C2562A</Code>
          <Code size="s" tone="secondary">
            rgb(194, 86, 42)
          </Code>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Colour codes" code chip={<Chip icon={<KitEyedropper16 />}>Picked 21:25</Chip>}>
        <Row gap={16} align="stretch" grow>
          <span style={{ height: "100%", aspectRatio: "1", flexShrink: 0 }} className="wf-box">
            <Block />
          </span>
          <Grow>
            <CodeRows />
          </Grow>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Colour codes"
      code
      chip={<Button icon={<KitEyedropper16 />}>Pick</Button>}
      footer={
        <Row between grow>
          <Text tone="primary">On #F4EFE6: 3.9:1, large text only</Text>
          <Row gap={4}>
            {["#1F3A5F", "#E9B872", "#8FB3A5", "#F4EFE6"].map((c) => (
              <span key={c} className="wf-swatch" style={{ width: 16, height: 16, background: c, borderRadius: 4 }} aria-hidden />
            ))}
          </Row>
        </Row>
      }
    >
      <Block h={72} />
      <CodeRows big />
    </WidgetFrame>
  );
}

/* ---------- Base64 (272:28145) ---------- */

const B64 = "ZmllbGRub3RlOnByZXZpZXc=";
const PLAIN = "fieldnote:preview";

function Base64({ size }: V) {
  const icon = <KitExchange16 />;
  const seg = <Segmented items={["Encode", "Decode"]} on={1} />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Base64" code>
        <Chip icon={<KitExchange16 />}>Decoded</Chip>
        <Stack gap={0}>
          <Code size="m">{PLAIN}</Code>
          <Text>From clipboard</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Base64" code chip={seg} footer={<Text>17 characters, UTF-8</Text>}>
        <Well pad={12} padY={8} gap={4}>
          <Code size="s" tone="secondary">
            {B64}
          </Code>
          <Code size="l">{PLAIN}</Code>
        </Well>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Base64"
      code
      chip={seg}
      footer={
        <Row between grow>
          <Text tone="primary">17 characters, UTF-8</Text>
          <Button accent icon={<KitCopy16 />}>
            Copy
          </Button>
        </Row>
      }
    >
      <Stack gap={4}>
        <Text>Input</Text>
        <Well pad={12} gap={0}>
          <Code size="m">{B64}</Code>
        </Well>
      </Stack>
      <Stack gap={4}>
        <Text>Output</Text>
        <Well pad={12} gap={0}>
          <Code size="xl">{PLAIN}</Code>
        </Well>
      </Stack>
      <Row gap={4}>
        <KitShieldCheck16 className="wf-check" />
        <Text kind="caption" tone="primary">
          Encodes as you type. Nothing leaves this PC
        </Text>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- UUID (272:28625) ---------- */

const ID = "f5150555-c978-47f4-a733-e325d311b44c";

function Uuid({ size }: V) {
  const icon = <KitKey16 />;
  const copied = <Chip tone="success" icon={<KitCheck16 />}>Copied 21:24</Chip>;
  const buttons = (
    <Row gap={8}>
      <Button accent icon={<KitCopy16 />}>
        Copy
      </Button>
      <Button icon={<KitRefresh16 />}>New</Button>
    </Row>
  );
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="UUID"
        code
        footer={
          <Row gap={8}>
            <IconButton>
              <KitCopy16 />
            </IconButton>
            <IconButton>
              <KitRefresh16 />
            </IconButton>
          </Row>
        }
      >
        <Stack gap={0}>
          <Code size="m">f5150555-c978-</Code>
          <Code size="m">47f4-a733-</Code>
          <Code size="m">e325d311b44c</Code>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="UUID v4" code chip={copied}>
        <Well pad={12} gap={0}>
          <Code size="m">{ID}</Code>
        </Well>
        {buttons}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="UUID v4" code chip={copied} footer={<Text kind="caption">Version 4, random. Click any to copy it again</Text>}>
      <Well pad={12} gap={0}>
        <Code size="m">{ID}</Code>
      </Well>
      {buttons}
      <Stack gap={4}>
        <Text kind="caption">Earlier today</Text>
        {["0a935c86-f579-44c2-b7c2-e10a8ee9a32b", "9d85800f-3452-4d55-a2ad-4774cc436881", "b2b97d84-01b0-4b82-b914-d051836ee6b6"].map((u) => (
          <Row key={u} gap={8}>
            <Grow>
              <Code size="m">{u}</Code>
            </Grow>
            <KitCopy16 className="wf-check" />
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Pull requests (272:28847) ---------- */

const PRS: [string, string, string, Tone, "success" | "warning" | "neutral", string][] = [
  ["#88", "Add result ranking", "Ready", "up", "success", "feat/search, by you, 25 min ago"],
  ["#87", "Bump next to 15.1", "Your review", "warn", "warning", "by Lena Novak, 3h ago"],
  ["#86", "Fix search on mobile", "Draft", "secondary", "neutral", "by Kenji Arai, yesterday"],
];

function PullRequests({ size }: V) {
  const icon = <KitPullRequest16 />;
  const review = <Chip tone="warning">1 to review</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="PRs" code footer={<Text tone="primary">1 waiting on you</Text>}>
        <Hero unit="open">3</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="fieldnote-web" code chip={review} footer={<Text kind="caption">#86 is a draft by Kenji Arai</Text>} gap={4}>
        {PRS.map(([n, t, s, tone]) => (
          <Row key={n} gap={8}>
            <Text>{n}</Text>
            <Grow>
              <Text kind="title" tone="primary" truncate>
                {t}
              </Text>
            </Grow>
            <Text tone={tone}>{s}</Text>
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="fieldnote-web, 3 open" code chip={review} footer={<Button full icon={<KitGlobe16 />}>Open in browser</Button>}>
      {PRS.map(([n, t, s, , chip, meta]) => (
        <Row key={n} gap={8} align="start">
          <Stack gap={0} grow>
            <Row gap={8}>
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text kind="title" tone="primary" truncate>
                {t}
              </Text>
            </Row>
            <Text kind="caption">{meta}</Text>
          </Stack>
          <Chip tone={chip}>{s}</Chip>
        </Row>
      ))}
      <Row gap={4}>
        <KitCheckCircle16 className="wf-check" />
        <Text tone="primary">Checks on #88: 2 passing, 1 running</Text>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Terminal (272:28991) ---------- */

function Terminal({ size }: V) {
  const icon = <KitTerminal16 />;
  const tests: Seg[] = ["Tests  ", ["128 passed", "up"], " (128)"];
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Terminal" code footer={<Text tone="primary">128 tests in 46s</Text>}>
        <Stack gap={8} align="start">
          <Code size="xl">npm test</Code>
          <Chip tone="success">Passed</Chip>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Terminal" code chip={<KeyCap>Ctrl + `</KeyCap>}>
        <Well pad={12} gap={8}>
          <Ln segs={["> npm test"]} />
          <Ln segs={tests} />
          <Ln segs={["Duration  46s"]} />
        </Well>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Terminal"
      code
      chip={<Chip dot={false}>PowerShell</Chip>}
      footer={
        <Well row pad={12} padY={8} gap={8} grow>
          <Grow>
            <Text tone="primary">Type a command</Text>
          </Grow>
          <KeyCap>Enter</KeyCap>
        </Well>
      }
    >
      <Well pad={12} gap={4} grow>
        <Ln segs={["C:\\dev\\fieldnote-web> git status"]} />
        <Ln segs={["On branch feat/search"]} />
        <Ln segs={["2 commits ahead of main"]} />
        <Ln segs={["\u00a0"]} />
        <Ln segs={["C:\\dev\\fieldnote-web> npm test"]} />
        <Ln segs={tests} />
        <Ln segs={["Duration  46s"]} />
      </Well>
    </WidgetFrame>
  );
}

/* ---------- Regex tester (272:29162) ---------- */

function TestLine() {
  return (
    <Row gap={0} align="baseline">
      <Code size="m">{"Gym\u00a0"}</Code>
      <Match>19:00</Match>
      <Code size="m">{",\u00a0call\u00a0"}</Code>
      <Match>21:00</Match>
      <Code size="m">{",\u00a0notes\u00a0"}</Code>
      <Match>22:15</Match>
    </Row>
  );
}

function RegexTester({ size }: V) {
  const icon = <KitAsterisk16 />;
  const three = <Chip tone="success">3 matches</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Regex" code footer={three}>
        <Stack gap={4}>
          <Code size="xl">{"\\d{2}:\\d{2}"}</Code>
          <Text kind="caption" tone="primary">
            18:30 to 22:15
          </Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Regex tester" code chip={three} footer={<Text tone="primary">Matches 19:00, 21:00 and 22:15</Text>}>
        <Well pad={12} gap={4}>
          <Code size="m">{"/\\d{2}:\\d{2}/g"}</Code>
          <TestLine />
        </Well>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Regex tester" code chip={three}>
      <Well row pad={12} gap={8}>
        <Grow>
          <Code size="xl">{"/\\d{2}:\\d{2}/"}</Code>
        </Grow>
        <Chip tone="accent" dot={false}>
          g
        </Chip>
        <Chip dot={false}>i</Chip>
        <Chip dot={false}>m</Chip>
      </Well>
      <Stack gap={4}>
        <Text>Test text</Text>
        <Well pad={12} gap={0}>
          <TestLine />
        </Well>
      </Stack>
      <Stack gap={4}>
        <Text>Matches</Text>
        {[
          ["19:00", "at 4"],
          ["21:00", "at 16"],
          ["22:15", "at 29"],
        ].map(([m, at]) => (
          <Row key={m} between>
            <Code size="l">{m}</Code>
            <Text kind="caption">{at}</Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

export const CODE: Record<string, Face> = {
  "Git branch": { icon: KitBranch16, icon20: KitBranch20, View: GitBranch },
  "Build status": { icon: KitCheckCircle16, icon20: KitCheckCircle20, View: BuildStatus },
  "Port monitor": { icon: KitPlugConnect16, icon20: KitPlugConnect20, View: PortMonitor },
  "JSON formatter": { icon: KitBraces16, icon20: KitBraces20, View: JsonFormatter },
  "Colour codes": { icon: KitPalette16, icon20: KitPalette20, View: ColourCodes },
  Base64: { icon: KitExchange16, icon20: KitExchange20, View: Base64 },
  UUID: { icon: KitKey16, icon20: KitKey20, View: Uuid },
  "Pull requests": { icon: KitPullRequest16, icon20: KitPullRequest20, View: PullRequests },
  Terminal: { icon: KitTerminal16, icon20: KitTerminal20, View: Terminal },
  "Regex tester": { icon: KitAsterisk16, icon20: KitAsterisk20, View: RegexTester },
};
