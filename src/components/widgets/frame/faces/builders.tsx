"use client";

/**
 * Builders on the WidgetFrame (round 16, faces A): Figma Widgets page, section
 * Builders (238:5), "X - variants" frames, Size S, M, L in Clear Light and Dark.
 * Claude Code usage and GitHub streak are in ./hero.tsx (the Hero set); the nine
 * round 18 Builders widgets are in ./round18.tsx.
 *
 * Where a Figma variant breaks the strict spec, the spec wins and the face keeps
 * Figma's content; each case is noted at the face. The usual ones: header to body
 * is 12 on S and M (Figma often draws 8), so an M list of three rows shows two and
 * a "1 more" caption, as Figma's own Vercel and Jira faces do; every variant gets
 * the frame's header (Docker M has none in Figma); header titles are Text/Label.
 * Sample data uses the made-up project Fieldnote (Figma's "KD board" and "KAL-"
 * keys become "FN"); the sample moment is Sat 5 Dec 2026, 21:27. Brand names are
 * integration labels only.
 */

import { KitCalendar16 } from "@/components/icons/kitset/KitCalendar16";
import { KitCircle16 } from "@/components/icons/kitset/KitCircle16";
import { KitAlertTriangle16 } from "@/components/icons/kitset/KitAlertTriangle16";
import { KitArrowUp16 } from "@/components/icons/kitset/KitArrowUp16";
import { KitBranch16 } from "@/components/icons/kitset/KitBranch16";
import { KitBug16 } from "@/components/icons/kitset/KitBug16";
import { KitCart16 } from "@/components/icons/kitset/KitCart16";
import { KitCash16 } from "@/components/icons/kitset/KitCash16";
import { KitCash20 } from "@/components/icons/kitset/KitCash20";
import { KitChats16 } from "@/components/icons/kitset/KitChats16";
import { KitCheckCircle16 } from "@/components/icons/kitset/KitCheckCircle16";
import { KitCloseCircle16 } from "@/components/icons/kitset/KitCloseCircle16";
import { KitCode16 } from "@/components/icons/kitset/KitCode16";
import { KitContrast16 } from "@/components/icons/kitset/KitContrast16";
import { KitCopy16 } from "@/components/icons/kitset/KitCopy16";
import { KitGlobe16 } from "@/components/icons/kitset/KitGlobe16";
import { KitGlobe20 } from "@/components/icons/kitset/KitGlobe20";
import { KitLink16 } from "@/components/icons/kitset/KitLink16";
import { KitMonitor16 } from "@/components/icons/kitset/KitMonitor16";
import { KitPlaySolid16 } from "@/components/icons/kitset/KitPlaySolid16";
import { KitPullRequest16 } from "@/components/icons/kitset/KitPullRequest16";
import { KitRefresh16 } from "@/components/icons/kitset/KitRefresh16";
import { KitRocket16 } from "@/components/icons/kitset/KitRocket16";
import { KitServer16 } from "@/components/icons/kitset/KitServer16";
import { KitServer20 } from "@/components/icons/kitset/KitServer20";
import { KitSparkle16 } from "@/components/icons/kitset/KitSparkle16";
import { KitStar16 } from "@/components/icons/kitset/KitStar16";
import { KitTimer16 } from "@/components/icons/kitset/KitTimer16";
import { KitVideo16 } from "@/components/icons/kitset/KitVideo16";
import type { ComponentType, ReactNode } from "react";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import { LemonSqueezyMark, PaddleMark } from "../logos";
import { Area, Avatar, Bars, Button, Chip, Dot, IconButton, Meter, Ring, Segmented, SplitMeter, Well, RingRow } from "../parts";
import { Code, Grow, Hero, HeroPhrase, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type Tone, type WidgetSize, useHost } from "../WidgetFrame";
import { Axis, brand, Contrib, Glyph, KV, MeterRow, Note, Segs, Spinner, StatWells, Trend } from "./hero";

type V = { size: WidgetSize };
type Icon = ComponentType<{ className?: string }>;

const GitHub = brand("GitHub");

/* ---------- Shared rows ---------- */

/** A list row: a lead (dot, icon), a Title over a caption, and whatever sits on the right. 32 tall. */
function Item({ lead, t, sub, right, code }: { lead?: ReactNode; t: ReactNode; sub?: ReactNode; right?: ReactNode; code?: boolean }) {
  return (
    <Row gap={8}>
      {lead}
      <Stack gap={0} grow>
        {code ? t : (
          <Text kind="title" tone="primary" truncate>
            {t}
          </Text>
        )}
        {sub !== undefined && (
          <Text kind="caption" truncate>
            {sub}
          </Text>
        )}
      </Stack>
      {right}
    </Row>
  );
}

/** A count as the hero with its noun beside it on the baseline (2 to review, 7 open). */
const Count = ({ n, of }: { n: string; of: string }) => (
  <Hero unit={of} unitKind="label">
    {n}
  </Hero>
);

/** The status dot of a deploy or a service. */
const S_UP: Tone = "up";
const status = (t: "up" | "warn" | "down" | "off") => <Dot d={8} tone={t === "off" ? "tertiary" : t} />;

/* ---------- Dev servers (80:809) ---------- */
// M: three servers do not fit under the 12 px header gap with their 32 px buttons; two
// show and a "1 more" caption names the third, as Figma's Vercel M does.

const SERVERS: [string, string, string, boolean][] = [
  [":3000", "next dev", "fieldnote-site, 2h 14m", true],
  [":5173", "vite", "fieldnote-api, 48m", true],
  [":5432", "postgres", "local, 3 days", true],
  [":6006", "storybook", "fieldnote-site, 12m", true],
  [":8080", "api", "stopped 20 min ago", false],
];

function Port({ port, cmd }: { port: string; cmd: string }) {
  return (
    <Row gap={4} align="baseline">
      <Code size="l">{port}</Code>
      <Text>{cmd}</Text>
    </Row>
  );
}

function DevServers({ size }: V) {
  const icon = <KitServer16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Dev servers"
        code
        footer={
          <Row gap={4}>
            <Dot d={8} tone="up" />
            <Port port=":3000" cmd="next dev" />
          </Row>
        }
      >
        <Count n="4" of="running" />
      </WidgetFrame>
    );
  const chip = <Chip tone="success">4 running</Chip>;
  const row = ([port, cmd, sub, on]: (typeof SERVERS)[number], withSub: boolean) => (
    <Item
      key={port}
      lead={status(on ? "up" : "off")}
      code
      t={<Port port={port} cmd={cmd} />}
      sub={withSub ? sub : undefined}
      right={<IconButton>{on ? <KitLink16 /> : <KitPlaySolid16 />}</IconButton>}
    />
  );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Dev servers" chip={chip} code footer={<Text kind="caption">1 more: :5432 postgres</Text>}>
        <Stack gap={4}>{SERVERS.slice(0, 2).map((s) => row(s, false))}</Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Dev servers"
      chip={chip}
      code
      footer={
        <Row between grow>
          <Text kind="caption">Ports 3000 to 9000</Text>
          <Row gap={8}>
            <IconButton>
              <KitRefresh16 />
            </IconButton>
            <Button>Stop all</Button>
          </Row>
        </Row>
      }
    >
      <Stack gap={4}>{SERVERS.map((s) => row(s, true))}</Stack>
    </WidgetFrame>
  );
}

/* ---------- Vercel deploys (80:1497) ---------- */

const Vercel = brand("Vercel");
const DEPLOYS: [string, string, "up" | "warn" | "down", string][] = [
  ["feat/saved-searches", "Add saved searches", "warn", "40s"],
  ["fix/mobile-nav", "Stop the nav menu clipping", "up", "1h"],
  ["feat/export", "Export to PDF", "down", "3h"],
];

function VercelDeploys({ size }: V) {
  const icon = <Vercel />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="fieldnote-site" footer={<Chip icon={<KitRocket16 />}>Production</Chip>}>
        <Stack gap={4}>
          <Row gap={4}>
            <Dot d={8} tone={S_UP} />
            <Hero>Ready</Hero>
          </Row>
          <Text>main, 2 min ago</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="fieldnote-site" chip={<Chip tone="warning">1 building</Chip>} footer={<Text kind="caption">1 more: fix/mobile-nav, 1h</Text>}>
        <Stack gap={4}>
          <Item lead={status("up")} t="main" sub="Tighten result card gaps" right={<Text>2m</Text>} />
          <Item lead={status("warn")} t="feat/saved-searches" sub="Add saved searches" right={<Text>40s</Text>} />
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="fieldnote-site" chip={<Chip icon={<KitRocket16 />}>Production</Chip>}>
      <Well pad={12} gap={8}>
        <Row between>
          <Chip tone="success">Ready</Chip>
          <Text>2 min ago</Text>
        </Row>
        <Stack gap={4}>
          <Small>Tighten result card gaps</Small>
          <Text>main, 41 s build, by mara-builds</Text>
        </Stack>
        <Row gap={8}>
          <Button accent icon={<KitGlobe16 />}>
            Visit
          </Button>
          <Button>Logs</Button>
        </Row>
      </Well>
      <Stack gap={4}>
        {DEPLOYS.map(([b, m, t, w]) => (
          <Item key={b} lead={status(t)} t={b} sub={m} right={<Text>{w}</Text>} />
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Docker containers (80:2419) ---------- */
// M: Figma draws three rows and no header; with the frame's header two rows fit, and
// a caption names the other running containers. S: "Docker" as the S title.

const Docker = brand("Docker");
const CONTAINERS: [string, string, number, string, string, boolean][] = [
  ["web", "node:22-alpine", 0.12, "12%", "184 MB", true],
  ["db", "postgres:17", 0.04, "4%", "312 MB", true],
  ["worker", "python:3.13", 0.18, "18%", "220 MB", true],
  ["cache", "redis:7", 0.01, "1%", "24 MB", true],
  ["proxy", "caddy:2", 0.005, "0%", "18 MB", true],
  ["search", "meilisearch", 0, "Stopped", "", false],
];

function DockerContainers({ size }: V) {
  const icon = <Docker />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Docker" chip={<Chip tone="success">Up</Chip>} code footer={<Segs n={7} on={5} tones={(i) => (i < 5 ? "var(--wf-up)" : undefined)} />}>
        <Count n="5" of="of 7 running" />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="fieldnote compose" code footer={<Text kind="caption">3 more running: worker, cache, proxy</Text>}>
        <Stack gap={4}>
          {CONTAINERS.slice(0, 2).map(([n, img, p, cpu]) => (
            <Item
              key={n}
              lead={status("up")}
              t={n}
              sub={img}
              right={
                <Row gap={8}>
                  <span style={{ width: 44 }}>
                    <Meter p={p} h={4} />
                  </span>
                  <span style={{ width: 28, textAlign: "right" }}>
                    <Text>{cpu}</Text>
                  </span>
                </Row>
              }
            />
          ))}
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="fieldnote compose" chip={<Chip tone="success">5 of 7 running</Chip>} code>
      <Row gap={8} padX={16}>
        <Grow>
          <Text kind="caption">Container</Text>
        </Grow>
        <span style={{ width: 96 }}>
          <Text kind="caption">CPU</Text>
        </span>
        <span style={{ width: 48 }}>
          <Text kind="caption">Memory</Text>
        </span>
      </Row>
      <Stack gap={4}>
        {CONTAINERS.map(([n, img, p, cpu, mem, on]) => (
          <Item
            key={n}
            lead={status(on ? "up" : "off")}
            t={n}
            sub={img}
            right={
              on ? (
                <Row gap={8}>
                  <span style={{ width: 56 }}>
                    <Meter p={p} h={4} />
                  </span>
                  <span style={{ width: 32 }}>
                    <Text>{cpu}</Text>
                  </span>
                  <span style={{ width: 48 }}>
                    <Text>{mem}</Text>
                  </span>
                </Row>
              ) : (
                <Text>Stopped</Text>
              )
            }
          />
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- GitHub PRs (81:1366) ---------- */

const PRS: [string, string, string, "pass" | "run" | "fail"][] = [
  ["Saved searches", "#142, fieldnote-site", "4", "pass"],
  ["Pricing page copy", "#137, fieldnote-site", "1", "run"],
  ["Fix filter chip spacing", "#139, fieldnote-api", "6", "fail"],
  ["Retry failed webhooks", "#131, fieldnote-site", "2", "pass"],
  ["Dark mode timing", "#128, fieldnote-api", "0", "pass"],
];
const Check = ({ s }: { s: "pass" | "run" | "fail" }) => (s === "pass" ? <Glyph icon={KitCheckCircle16} tone="up" /> : s === "fail" ? <Glyph icon={KitCloseCircle16} tone="down" /> : <Spinner />);

function GitHubPRs({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<GitHub />} title="Pull requests" footer={<Chip>4 open, 1 draft</Chip>}>
        <Count n="2" of="to review" />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<GitHub />} title="Pull requests" chip={<Chip tone="accent">2 to review</Chip>} footer={<Text kind="caption">1 more: Fix filter chip spacing</Text>}>
        <Stack gap={4}>
          {PRS.slice(0, 2).map(([t, sub, , s]) => (
            <Item key={t} lead={<Glyph icon={KitPullRequest16} />} t={t} sub={sub} right={<Check s={s} />} />
          ))}
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={<GitHub />} title="Pull requests" chip={<Segmented items={["Review", "Mine"]} />} footer={<Text kind="caption">Checks: 3 passing, 1 running, 1 failing</Text>}>
      <Stack gap={8}>
        {PRS.map(([t, sub, c, s]) => (
          <Item
            key={t}
            lead={<Glyph icon={KitPullRequest16} />}
            t={t}
            sub={sub}
            right={
              <Row gap={8}>
                <Row gap={4}>
                  <Glyph icon={KitChats16} />
                  <Text>{c}</Text>
                </Row>
                <Check s={s} />
              </Row>
            }
          />
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- GitHub CI (81:2270) ---------- */

const RUNS = [14, 21, 19, 17, 15, 22, 20, 18, 16, 14, 21, 19, 10, 15, 22, 20, 18, 16, 14, 21].map((x) => x / 22);
const runTone = (fail: number) => (i: number) => (i === fail ? "var(--wf-down)" : "var(--wf-up)");

function GitHubCI({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<GitHub />} title="CI, main" footer={<Bars v={RUNS.slice(0, 10)} h={24} radius={999} tones={runTone(6)} grow={false} />}>
        <Stack gap={4}>
          <Row gap={8}>
            <Glyph icon={KitCheckCircle16} tone="up" />
            <Small>Passing</Small>
          </Row>
          <Text>Run 418, 3 min ago</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<GitHub />} title="fieldnote-site, main" chip={<Chip tone="success">Passing</Chip>} footer={<Note icon={KitBranch16}>Run 418 on main, started 3 min ago</Note>}>
        <Stack gap={4}>
          {(
            [
              ["Build", "2m 10s", true],
              ["Tests", "4m 02s", true],
              ["Lint", "running", false],
            ] as const
          ).map(([k, v, ok]) => (
            <Row key={k} gap={8}>
              {ok ? <Glyph icon={KitCheckCircle16} tone="up" /> : <Spinner />}
              <Grow>
                <Text kind="title" tone="primary">
                  {k}
                </Text>
              </Grow>
              <Text>{v}</Text>
            </Row>
          ))}
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={<GitHub />} title="fieldnote-site" chip={<Chip tone="success">Passing</Chip>}>
      <Well pad={12} gap={4}>
        <Small>Run 418 on main</Small>
        <Text>Tighten result card gaps, 6m 12s, 3 min ago</Text>
      </Well>
      <Stack gap={8}>
        {(
          [
            ["Install", 0.13, "48s"],
            ["Build", 0.35, "2m 10s"],
            ["Tests", 0.65, "4m 02s"],
            ["Lint", 0.08, "31s"],
          ] as const
        ).map(([k, p, v]) => (
          <Row key={k} gap={8}>
            <Row gap={4} style={{ width: 119 }}>
              <Glyph icon={KitCheckCircle16} tone="up" />
              <Text>{k}</Text>
            </Row>
            <Grow>
              <Meter p={p} tone="up" />
            </Grow>
            <span style={{ width: 40, textAlign: "right" }}>
              <Text kind="caption">{v}</Text>
            </span>
          </Row>
        ))}
      </Stack>
      <Stack gap={4}>
        <Axis items={["Last 20 runs", "19 passed"]} />
        <Bars v={RUNS} h={24} radius={999} tones={runTone(12)} />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- GitHub stars (81:2780) ---------- */

const STARS = [0.08, 0.12, 0.18, 0.22, 0.3, 0.34, 0.42, 0.48, 0.55, 0.6, 0.7, 0.76, 0.86, 0.94];

function GitHubStars({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<GitHub />} title="Stars" footer={<Chip tone="up">38 this week</Chip>}>
        <Stack gap={4}>
          <Hero>2,431</Hero>
          <Text>fieldnote-site</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<GitHub />} title="Stars">
        <Row gap={16} align="stretch" grow>
          <Stack gap={8} justify="end" style={{ width: 104 }}>
            <Hero>2,431</Hero>
            <Chip tone="up">38 this week</Chip>
          </Stack>
          <Stack gap={4} grow>
            <Area pts={STARS} />
            <Axis items={["30 days ago", "Today"]} />
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={<GitHub />} title="Stars" chip={<Segmented items={["30D", "1Y"]} />}>
      <Row between>
        <Hero>2,431</Hero>
        <Chip tone="up">221 this month</Chip>
      </Row>
      <Area pts={STARS} h={76} />
      <Stack gap={8}>
        {(
          [
            ["fieldnote-site", "2,431", "38"],
            ["fieldnote-icons", "612", "11"],
            ["note-scripts", "208", "2"],
          ] as const
        ).map(([r, n, w]) => (
          <Row key={r} gap={8}>
            <Glyph icon={KitStar16} />
            <Grow>
              <Text kind="title" tone="primary">
                {r}
              </Text>
            </Grow>
            <Text kind="title" tone="primary">
              {n}
            </Text>
            <Chip tone="up">{w}</Chip>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Netlify deploys (81:3426) ---------- */

const Netlify = brand("Netlify");
const STEPS = ["Start", "Build", "Deploy", "Done"];
const stepTone = (i: number) => (i === 0 ? "var(--wf-up)" : i === 1 ? "var(--wf-warn)" : undefined);
const Steps = ({ grow }: { grow?: boolean }) => (
  <Stack gap={4} grow={grow}>
    <Segs n={4} on={0} tones={stepTone} />
    <Axis items={STEPS} />
  </Stack>
);

function NetlifyDeploys({ size }: V) {
  const icon = <Netlify />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="fieldnote-docs" footer={<Chip icon={<KitBranch16 />}>main</Chip>}>
        <Stack gap={4}>
          <Row gap={8}>
            <Dot d={8} tone="up" />
            <Small>Published</Small>
          </Row>
          <Text>Deploy 47, 4 min ago</Text>
        </Stack>
      </WidgetFrame>
    );
  const chip = <Chip tone="warning">Building</Chip>;
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="fieldnote-docs" chip={chip} footer={<Steps grow />}>
        <Stack gap={4}>
          <Text kind="title" tone="primary">
            Deploy 48: Add guide pages
          </Text>
          <Text>Started 1 min ago, about 2 min left</Text>
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="fieldnote-docs" chip={chip} footer={<Note icon={KitGlobe16}>Live site: deploy 47, since 21:23</Note>}>
      <Well pad={12} gap={8}>
        <Stack gap={4}>
          <Small>Deploy 48: Add guide pages</Small>
          <Text>main, started 1 min ago</Text>
        </Stack>
        <Steps />
      </Well>
      <Stack gap={8}>
        <Item lead={status("up")} t="Deploy 47: Fix nav contrast" sub="4 min ago" />
        <Item lead={status("up")} t="Deploy 46: Pricing copy" sub="2h ago" />
        <Item lead={status("down")} t="Deploy 45: New screenshots" sub="Failed, yesterday" />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Codex usage (83:2178) ---------- */

const Codex = brand("Codex");

function Limit({ k, v, p, grow }: { k: string; v: string; p: number; grow?: boolean }) {
  return (
    <Stack gap={4} grow={grow}>
      <KV k={k} v={v} />
      <Meter p={p} />
    </Stack>
  );
}

function CodexUsage({ size }: V) {
  const icon = <Codex />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Codex" footer={<Segs n={10} on={5} h={8} />}>
        <Stack gap={4}>
          <Hero>48%</Hero>
          <Text>of weekly limit</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Codex">
        <Row gap={16} align="stretch" grow>
          <Stack gap={4} justify="end" style={{ width: 104 }}>
            <Hero>48%</Hero>
            <Text>weekly limit</Text>
          </Stack>
          <Stack gap={8} grow>
            <Limit k="5-hour window" v="22%" p={0.22} />
            <Limit k="This week" v="48%" p={0.48} />
            <Text kind="caption">Resets Monday 09:00</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Codex" chip={<Chip icon={<KitMonitor16 />}>This PC</Chip>} footer={<Note icon={KitTimer16}>Weekly limit resets Mon 09:00</Note>}>
      <Hero unit="of weekly limit" unitKind="label">
        48%
      </Hero>
      <Row gap={16}>
        <Limit grow k="5-hour window" v="22%" p={0.22} />
        <Limit grow k="This week" v="48%" p={0.48} />
      </Row>
      <Stack gap={4}>
        <Bars v={[21, 50, 32, 64, 43, 14, 39].map((x) => x / 64)} h={64} gap={4} labels={["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]} />
        <Text kind="caption">Tasks run per day</Text>
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Grok Build (83:3584) ---------- */
// S: the footer line wraps to two lines (it is wider than the S tile).

const Cursor = brand("Cursor");

function AgentSteps() {
  const step = (lead: ReactNode, t: string) => (
    <Row gap={4}>
      {lead}
      <Text kind="caption">{t}</Text>
    </Row>
  );
  return (
    <Row gap={8}>
      {step(<Glyph icon={KitCheckCircle16} tone="up" />, "Plan")}
      {step(<Spinner />, "Edit")}
      {step(<Dot d={8} tone="track" />, "Test")}
      {step(<Dot d={8} tone="track" />, "Review")}
    </Row>
  );
}

function GrokBuild({ size }: V) {
  const icon = <Cursor />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Grok Build" footer={<Text wrap>Step 2 of 4, 62% of limit</Text>}>
        <Row gap={4}>
          <Spinner />
          <Small>Running</Small>
        </Row>
        <Text kind="title" tone="primary">
          Refactor search
        </Text>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Grok Build"
        chip={<Chip tone="warning">Running</Chip>}
        footer={
          <Row between grow>
            <AgentSteps />
            <Button>Open</Button>
          </Row>
        }
      >
        <Stack gap={4}>
          <Small>Refactor search layout</Small>
          <Text>fieldnote-api, 6 min. 312 of 500 used</Text>
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Grok Build"
      chip={<Chip tone="warning">1 running</Chip>}
      footer={
        <Stack gap={8} grow>
          <Row between>
            <Text>Requests this month</Text>
            <Text>312 of 500, resets in 9 days</Text>
          </Row>
          <Meter p={0.62} />
        </Stack>
      }
    >
      <Well pad={12} gap={8}>
        <Stack gap={4}>
          <Small>Refactor search layout</Small>
          <Text>fieldnote-api, 6 min, 14 files changed</Text>
        </Stack>
        <Row between>
          <AgentSteps />
          <Button>Open</Button>
        </Row>
      </Well>
      <Stack gap={8}>
        <Item lead={status("up")} t="Add keyboard shortcuts" sub="Merged, 1h ago" />
        <Item lead={status("warn")} t="Filter chip spacing" sub="Waiting for you, 3h ago" />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- API spend (83:4484) ---------- */

const Anthropic = brand("Anthropic");
const OpenAI = brand("OpenAI");
const SPEND: [Icon, string, string, string][] = [
  [Anthropic, "Anthropic", "$52.10", "var(--wf-mark)"],
  [OpenAI, "OpenAI", "$24.60", "var(--wf-ink-2)"],
  [KitCode16, "Other", "$7.50", "var(--wf-well-strong)"],
];
const DAYS = [17, 28, 33, 23, 46, 50, 26, 20, 40, 45, 32, 22, 16, 30, 36, 56, 43, 26, 18, 34, 27, 24, 23, 28].map((x) => x / 56);

function SpendRows({ swatch }: { swatch?: boolean }) {
  return (
    <Stack gap={8} grow>
      {SPEND.map(([I, n, v, c]) => (
        <Row key={n} gap={8}>
          {swatch && <span style={{ width: 8, height: 8, borderRadius: 2, background: c }} aria-hidden />}
          <I className="wf-check" />
          <Grow>
            <Text>{n}</Text>
          </Grow>
          <Text kind="title" tone="primary">
            {v}
          </Text>
        </Row>
      ))}
    </Stack>
  );
}

function ApiSpend({ size }: V) {
  const icon = <KitCash16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="API spend" footer={<Meter p={0.56} />}>
        <Stack gap={4}>
          <Hero>$84.20</Hero>
          <Text>of $150 this month</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="API spend">
        <Row gap={16} align="start">
          <Stack gap={8} style={{ width: 128 }}>
            <Hero>$84.20</Hero>
            <Text>56% of $150</Text>
            <Meter p={0.56} />
          </Stack>
          <SpendRows />
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="API spend" chip={<Segmented items={["Month", "Week"]} />}>
      <Row between>
        <Hero>$84.20</Hero>
        <Chip icon={<KitCash16 />}>Budget $150</Chip>
      </Row>
      <Stack gap={4}>
        <Bars v={DAYS} h={56} gap={4} radius={2} />
        <Axis items={["1 Dec", "About $3.40 a day", "Today"]} />
      </Stack>
      <SplitMeter
        h={6}
        parts={[
          [0.62, "var(--wf-mark)"],
          [0.29, "var(--wf-ink-2)"],
          [0.09, "var(--wf-well-strong)"],
        ]}
      />
      <SpendRows swatch />
    </WidgetFrame>
  );
}

/* ---------- Jira tickets (84:2864) ---------- */
// S: "Assigned to you" does not fit beside the Coming soon chip on S; the S title is "Assigned".

const Jira = brand("Jira");
const TICKETS: [string, string, "up" | "down", "warn" | "tertiary" | "up", string][] = [
  ["Card hover states", "FN-214", "up", "warn", "In progress"],
  ["Refund webhook", "FN-209", "up", "tertiary", "To do"],
  ["Refund email copy", "FN-198", "up", "up", "In review"],
  ["Image upload skips", "FN-191", "down", "tertiary", "To do"],
  ["Shortcuts on Windows 10", "FN-188", "up", "warn", "In progress"],
];

function Ticket({ t }: { t: (typeof TICKETS)[number] }) {
  const [title, key, kind, st, label] = t;
  return (
    <Item
      lead={<span style={{ width: 10, height: 10, borderRadius: 3, flexShrink: 0, background: kind === "up" ? "var(--wf-up)" : "var(--wf-down)" }} aria-hidden />}
      t={title}
      sub={key}
      right={
        <Row gap={4}>
          <Dot tone={st} />
          <Text kind="caption">{label}</Text>
        </Row>
      }
    />
  );
}

function JiraTickets({ size }: V) {
  const icon = <Jira />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Assigned" footer={<Chip tone="warning">2 due today</Chip>}>
        <Count n="7" of="open" />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Assigned to you" chip={<Chip tone="warning">2 due today</Chip>} footer={<Text kind="caption">1 more: Refund email copy</Text>}>
        <Stack gap={4}>
          {TICKETS.slice(0, 2).map((t) => (
            <Ticket key={t[1]} t={t} />
          ))}
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="FN board"
      chip={<Segmented items={["Mine", "Watching"]} />}
      footer={
        <Stack gap={4} grow>
          <Row between>
            <Text>Sprint 14</Text>
            <Text kind="caption">4 days left, 9 of 16 done</Text>
          </Row>
          <Meter p={0.56} />
        </Stack>
      }
    >
      <Stack gap={8}>
        {TICKETS.map((t) => (
          <Ticket key={t[1]} t={t} />
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Linear issues (84:3513) ---------- */
// Issue keys: Figma's "KAL-" sample keys become Fieldnote's "FN-".

const Linear = brand("Linear");

function LinearIssues({ size }: V) {
  const { soon } = useHost();
  const icon = <Linear />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Cycle 12" chip={<Text>4d left</Text>}>
        {soon ? (
          <RingRow p={0.64} value="64%" caption="done" />
        ) : (
          <Ring p={0.64} d={88} stroke={6}>
            <RingValue>64%</RingValue>
            <Text kind="caption">done</Text>
          </Ring>
        )}
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Fieldnote team">
        <Row gap={16}>
          <Ring p={0.64} d={88} stroke={6}>
            <RingValue>64%</RingValue>
            <Text kind="caption">14 of 22</Text>
          </Ring>
          <Stack gap={8}>
            <Stack gap={4}>
              <Small>Cycle 12</Small>
              <Text>Ends Wednesday, 4 days left</Text>
            </Stack>
            <Row gap={4}>
              <Chip tone="error">1 urgent</Chip>
              <Chip tone="warning">3 high</Chip>
            </Row>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Fieldnote team" chip={<Chip tone="accent">Cycle 12</Chip>}>
      <Row gap={16}>
        <Ring p={0.64} d={120} stroke={8}>
          <RingValue>64%</RingValue>
        </Ring>
        <Stack gap={4}>
          <Small>14 of 22 done</Small>
          <Text>4 days left, 3 in progress</Text>
        </Stack>
      </Row>
      <Stack gap={8}>
        <Item lead={<Glyph icon={KitContrast16} tone="warn" />} t="Sync conflicts on reconnect" sub="FN-88" />
        <Item lead={<Glyph icon={KitCircle16} />} t="Tag picker search" sub="FN-91" />
        <Item lead={<Glyph icon={KitCheckCircle16} tone="accent" />} t="Battery saver toggle" sub="FN-84" />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Slack unread (84:4160) ---------- */
// Figma's avatar for Alex Morgan reads "DB"; the face uses their initials.

const Slack = brand("Slack");
const MSGS: [string, string, string, string][] = [
  ["AM", "Alex Morgan", "DM, 21:20", "Can you check the billing sandbox before we flip it?"],
  ["HI", "Hana Ito", "#launch, 21:02", "The pricing page copy is in, take a look when you can."],
  ["SO", "Sam Ortiz", "#launch, 20:41", "Uploaded the new demo video, 38s, under 4 MB."],
];

function SlackUnread({ size }: V) {
  const icon = <Slack />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Slack" footer={<Chip tone="accent">3 mentions</Chip>}>
        <Count n="12" of="unread" />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Fieldnote workspace" chip={<Text>12 unread</Text>}>
        <Stack gap={8}>
          {(
            [
              [<Glyph key="i" icon={KitChats16} />, "#launch", "@2", "5"],
              [<Glyph key="i" icon={KitChats16} />, "#design", null, "4"],
              [<Avatar key="i" i="AM" d={20} />, "Alex Morgan", "@1", "3"],
            ] as const
          ).map(([lead, n, at, c]) => (
            <Row key={n} gap={8}>
              {lead}
              <Grow>
                <Text kind="title" tone="primary">
                  {n}
                </Text>
              </Grow>
              {at && (
                <Chip tone="accent" dot={false}>
                  {at}
                </Chip>
              )}
              <Text>{c}</Text>
            </Row>
          ))}
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Fieldnote workspace"
      chip={<Segmented items={["Mentions", "All"]} />}
      footer={
        <Row between grow>
          <Text kind="caption">3 mentions, 9 more unread</Text>
          <Button>Open Slack</Button>
        </Row>
      }
    >
      <Stack gap={12}>
        {MSGS.map(([i, n, meta, m]) => (
          <Row key={n} gap={8} align="start">
            <Avatar i={i} />
            <Stack gap={0} grow>
              <Row gap={4} align="baseline">
                <Text kind="title" tone="primary">
                  {n}
                </Text>
                <Text kind="caption">{meta}</Text>
              </Row>
              <Text kind="body" tone="primary" wrap>
                {m}
              </Text>
            </Stack>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Next meeting (84:4800) ---------- */
// S: "in 18 min" is a phrase, so it takes the phrase hero (Figma sets it in Display/S too).

const Meet = brand("Google Meet");
const PEOPLE: [string, string, "up" | "warn", string][] = [
  ["HI", "Hana Ito", "up", "Accepted"],
  ["AM", "Alex Morgan", "up", "Accepted"],
  ["SO", "Sam Ortiz", "warn", "Maybe"],
];

function NextMeeting({ size }: V) {
  const icon = <Meet />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Meeting" footer={<Text>21:45 to 22:15</Text>}>
        <Stack gap={4}>
          <HeroPhrase>in 18 min</HeroPhrase>
          <Text kind="title" tone="primary">
            Launch sync
          </Text>
        </Stack>
      </WidgetFrame>
    );
  const chip = <Chip tone="accent" icon={<KitTimer16 />}>in 18 min</Chip>;
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Google Meet"
        chip={chip}
        footer={
          <Row between grow>
            <Row gap={4}>
              {["HI", "AM", "SO", "+1"].map((i) => (
                <Avatar key={i} i={i} />
              ))}
            </Row>
            <Button accent icon={<KitVideo16 />}>
              Join
            </Button>
          </Row>
        }
      >
        <Stack gap={4}>
          <Small>Launch sync</Small>
          <Text>21:45 to 22:15, 4 people</Text>
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Google Meet"
      chip={chip}
      footer={
        <Row gap={8}>
          <Button accent icon={<KitVideo16 />}>
            Join
          </Button>
          <Button icon={<KitCopy16 />}>Copy link</Button>
        </Row>
      }
    >
      <Stack gap={4}>
        <Small>Launch sync</Small>
        <Text>21:45 to 22:15</Text>
      </Stack>
      <Stack gap={8}>
        {PEOPLE.map(([i, n, t, s]) => (
          <Row key={n} gap={8}>
            <Avatar i={i} />
            <Grow>
              <Text kind="title" tone="primary">
                {n}
              </Text>
            </Grow>
            <Row gap={4}>
              <Dot tone={t} />
              <Text kind="caption">{s}</Text>
            </Row>
          </Row>
        ))}
      </Stack>
      <Well pad={12} gap={4}>
        <Text>Agenda</Text>
        <Text kind="body" tone="primary" wrap>
          Billing go-live, pricing copy, launch post
        </Text>
      </Well>
    </WidgetFrame>
  );
}

/* ---------- Stripe revenue (85:3582) ---------- */
// M uses the chart-row exception (number and bars on the chart baseline). S: the title
// is the brand, "Stripe", as on M (round 44, owner: a revenue card is told apart by its
// name, not only its logo; Figma's "Revenue today" is too wide beside the Coming soon chip).

const Stripe = brand("Stripe");
const WEEK = [58, 66, 54, 78, 74, 63, 88].map((x) => x / 88);

function StripeRevenue({ size }: V) {
  const icon = <Stripe />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Stripe" footer={<Text>23 sales, 1 refund</Text>}>
        <Stack gap={4}>
          <Hero>$1,248</Hero>
          <Chip tone="up">18% vs Friday</Chip>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Stripe" exception="chartRow">
        <Row gap={16} align="end" grow>
          <Stack gap={8} style={{ width: 128 }}>
            <Text kind="caption">Revenue today</Text>
            <Hero>$1,248</Hero>
            <Chip tone="up">18%</Chip>
          </Stack>
          <Grow>
            <Bars v={WEEK} h={64} gap={4} labels={["S", "M", "T", "W", "T", "F", "S"]} />
          </Grow>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Fieldnote"
      chip={<Segmented items={["Today", "Month"]} />}
      footer={
        <Stack gap={4} grow>
          {(
            [
              ["Fieldnote Pro, yearly", "2 min ago", "$48.00"],
              ["Team plan, 3 seats", "9 min ago", "$72.00"],
            ] as const
          ).map(([n, w, v]) => (
            <Row key={n} gap={8}>
              <Dot tone="up" />
              <Text tone="primary">{n}</Text>
              <Grow>
                <Text kind="caption">{w}</Text>
              </Grow>
              <Text kind="title" tone="primary">
                {v}
              </Text>
            </Row>
          ))}
        </Stack>
      }
    >
      <Row between>
        <Hero>$1,248</Hero>
        <Chip tone="up">18% vs Friday</Chip>
      </Row>
      <Area pts={[0.2, 0.28, 0.24, 0.4, 0.36, 0.5, 0.46, 0.62, 0.58, 0.72, 0.8, 0.9]} h={60} />
      <StatWells
        items={[
          ["Payments", "23"],
          ["Refunds", "1"],
          ["Month", "$18.4k"],
        ]}
      />
    </WidgetFrame>
  );
}

/* ---------- Live users (85:4313) ---------- */

const Plausible = brand("Plausible");

/** A live dot: the up colour in a soft accent halo. */
function Pulse({ d = 20 }: { d?: 12 | 20 }) {
  return (
    <span style={{ display: "grid", placeItems: "center", width: d, height: d, flexShrink: 0, borderRadius: 999, background: "var(--wf-soft)" }} aria-hidden>
      <span style={{ width: d / 2, height: d / 2, borderRadius: 999, background: "var(--wf-up)" }} />
    </span>
  );
}

const PAGES: [string, number, string][] = [
  ["/", 0.38, "14"],
  ["/docs", 0.3, "11"],
  ["/pricing", 0.19, "7"],
  ["/blog", 0.13, "5"],
];

function LiveUsers({ size }: V) {
  const icon = <Plausible />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Live now"
        footer={
          <Row gap={4}>
            <Pulse d={12} />
            <Text>on fieldnote.app</Text>
          </Row>
        }
      >
        <Hero>37</Hero>
      </WidgetFrame>
    );
  const pages = (n: number) => (
    <Stack gap={8} grow>
      <Text kind="caption">Top pages</Text>
      {PAGES.slice(0, n).map(([p, v, c]) => (
        <MeterRow key={p} k={p} p={v} v={c} kw={56} vw={20} />
      ))}
    </Stack>
  );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Live">
        <Row gap={16} align="start">
          <Stack gap={4} style={{ width: 96 }}>
            <Row gap={8}>
              <Hero>37</Hero>
              <Pulse />
            </Row>
            <Text>visitors now</Text>
          </Stack>
          {pages(3)}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="fieldnote.app" chip={<Chip tone="success">Live</Chip>}>
      <Row between>
        <Row gap={8}>
          <Hero>37</Hero>
          <Pulse />
        </Row>
        <Text>1,904 today</Text>
      </Row>
      <Area pts={[0.3, 0.42, 0.36, 0.5, 0.46, 0.58, 0.52, 0.66, 0.6, 0.72, 0.68, 0.76]} h={48} />
      {pages(4)}
    </WidgetFrame>
  );
}

/* ---------- Product Hunt rank (85:4952) ---------- */

const PH = brand("Product Hunt");
const BOARD: [string, string, string][] = [
  ["#1", "Loomwell", "538"],
  ["#2", "Pagecraft", "448"],
  ["#3", "Paperlane", "412"],
  ["#4", "Tidy Inbox", "305"],
  ["#5", "Metric Lane", "271"],
];

function ProductHunt({ size }: V) {
  const icon = <PH />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Rank" footer={<Chip tone="up">28 last hour</Chip>}>
        <Stack gap={4}>
          <Hero>#3</Hero>
          <Text kind="title" tone="primary">
            412 upvotes
          </Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Product Hunt">
        <Row gap={16} align="start">
          <Stack gap={8} style={{ width: 76 }}>
            <Text kind="caption">Today&apos;s rank</Text>
            <Hero>#3</Hero>
          </Stack>
          <Stack gap={8} grow>
            <KV k="Upvotes" v="412" />
            <KV k="Comments" v="58" />
            <Stack gap={4}>
              <KV k="To #2" v="36 votes" />
              <Meter p={0.92} />
            </Stack>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Product of the day" chip={<Chip tone="up">28 last hour</Chip>} footer={<Text kind="caption">58 comments, ends 23:59 PT</Text>}>
      <Stack gap={4}>
        {BOARD.map(([r, n, v]) => (
          <Row key={r} gap={12} padX={8} padY={8} style={r === "#3" ? { background: "var(--wf-soft)", borderRadius: 8 } : undefined}>
            <span style={{ width: 24 }}>
              <Small>{r}</Small>
            </span>
            <Grow>
              <Text kind="title" tone="primary">
                {n}
              </Text>
            </Grow>
            <Row gap={4}>
              <Glyph icon={KitArrowUp16} />
              <Text kind="title" tone="primary">
                {v}
              </Text>
            </Row>
          </Row>
        ))}
      </Stack>
      <Note icon={KitArrowUp16}>Paperlane is 36 upvotes behind #2</Note>
    </WidgetFrame>
  );
}

/* ---------- Sentry errors (85:5912) ---------- */

const Sentry = brand("Sentry");
const ISSUES: [string, string, string, number[]][] = [
  ["TypeError: editor is undefined", "editor.ts, 9 users", "8", [0.2, 0.3, 0.25, 0.6, 0.5, 0.9]],
  ["Billing webhook timed out", "api/billing, 3 users", "4", [0.1, 0.4, 0.3, 0.2, 0.5, 0.45]],
  ["ChunkLoadError on /search", "next.js, 2 users", "2", [0.3, 0.2, 0.25, 0.1, 0.35, 0.3]],
];
const HOURLY = [3, 3, 13, 3, 3, 3, 3, 13, 3, 3, 13, 27, 3, 13, 3, 3, 13, 3, 27, 13, 3, 13, 40, 13].map((x) => x / 40);

function Issue({ i }: { i: (typeof ISSUES)[number] }) {
  const [t, sub, n, pts] = i;
  return (
    <Item
      lead={<Glyph icon={KitBug16} />}
      t={t}
      sub={sub}
      right={
        <Row gap={8}>
          <Trend pts={pts} w={40} h={16} tone="down" />
          <span style={{ width: 12, textAlign: "right" }}>
            <Text kind="title" tone="primary">
              {n}
            </Text>
          </span>
        </Row>
      }
    />
  );
}

function SentryErrors({ size }: V) {
  const icon = <Sentry />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Errors, 24h" footer={<Chip tone="error">3 new issues</Chip>}>
        <Count n="14" of="events" />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="fieldnote-site" chip={<Chip tone="error">3 new</Chip>} footer={<Text kind="caption">1 more: ChunkLoadError on /search</Text>}>
        <Stack gap={4}>
          {ISSUES.slice(0, 2).map((i) => (
            <Issue key={i[0]} i={i} />
          ))}
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="fieldnote-site" chip={<Segmented items={["24 h", "7 d"]} />}>
      <Row between>
        <Count n="14" of="events" />
        <Chip tone="success">6 fewer than yesterday</Chip>
      </Row>
      <Stack gap={4}>
        <Bars v={HOURLY} h={40} gap={4} radius={2} tones={() => "var(--wf-down)"} />
        <Axis items={["22:00 yesterday", "Now"]} />
      </Stack>
      <Stack gap={8}>
        {ISSUES.map((i) => (
          <Issue key={i[0]} i={i} />
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Uptime status (85:8240) ---------- */

const DAYS30 = Array.from({ length: 30 }, () => 1);

/** Thirty days as thin bars, up green, a slow day amber (2 px apart, so they fit an S tile). */
function UpBars({ warn, h = 14 }: { warn?: number; h?: number }) {
  return (
    <span className="wf-row" style={{ gap: 2, width: "100%", height: h, flexShrink: 0 }} aria-hidden>
      {DAYS30.map((_, i) => (
        <span key={i} style={{ flex: "1 1 0", borderRadius: 2, background: i === warn ? "var(--wf-warn)" : "var(--wf-up)" }} />
      ))}
    </span>
  );
}

function Site({ n, v, warn }: { n: string; v: string; warn?: number }) {
  return (
    <Stack gap={4}>
      <Row between>
        <Row gap={4}>
          <Dot d={8} tone="up" />
          <Text>{n}</Text>
        </Row>
        <Text kind="title" tone="primary">
          {v}
        </Text>
      </Row>
      <UpBars warn={warn} />
    </Stack>
  );
}

function Uptime({ size }: V) {
  const icon = <KitGlobe16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Uptime" footer={<UpBars h={16} />}>
        <Stack gap={8}>
          <Row gap={8}>
            <Dot d={8} tone="up" />
            <Hero>All up</Hero>
          </Row>
          <Text>99.98% in 30 days</Text>
        </Stack>
      </WidgetFrame>
    );
  const chip = <Chip tone="success">All up</Chip>;
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Uptime, 30 days" chip={chip}>
        <Site n="fieldnote.app" v="99.98%" />
        <Site n="api.fieldnote.app" v="100%" />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Uptime, 30 days" chip={chip}>
      <Stack gap={8}>
        <Site n="fieldnote.app" v="99.98%" />
        <Site n="api.fieldnote.app" v="100%" />
        <Site n="Checkout" v="99.91%" warn={21} />
        <Site n="License server" v="100%" />
      </Stack>
      <Well pad={12} gap={0}>
        <Text>Last incident</Text>
        <Text kind="title" tone="primary">
          Checkout slow for 14 min, 26 Nov
        </Text>
      </Well>
    </WidgetFrame>
  );
}

/* ---------- The AI usage faces: AI limits and the eight assistants ---------- */
// One layout, as in Figma: S a percent hero and a caption, M three meter rows under a
// plan chip, L three wells and a footnote. Figma's 20 px marks become the frame's 16 px
// header icon.

type LimitWellT = [string, string, number, string, Icon?];
type Ai = {
  icon: Icon;
  title: string;
  s: { title?: string; v: string; pct?: boolean; foot: string };
  chip: string;
  rows: [string, number, string, Icon?][];
  wells: LimitWellT[];
  foot: string;
};

function LimitWell({ w }: { w: LimitWellT }) {
  const [k, v, p, note, I] = w;
  return (
    <Well pad={12} padY={8} gap={8}>
      <Row gap={8}>
        {I && <I className="wf-check" />}
        <Grow>
          <Text kind="title" tone="primary">
            {k}
          </Text>
        </Grow>
        <Small>{v}</Small>
      </Row>
      <Meter p={p} />
      <Text kind="caption">{note}</Text>
    </Well>
  );
}

function ai(a: Ai): Face {
  const View = ({ size }: V) => {
    const icon = <a.icon />;
    if (size === "S")
      return (
        <WidgetFrame size="S" icon={icon} title={a.s.title ?? a.title} footer={
            <Text kind="caption" wrap>
              {a.s.foot}
            </Text>
          }>
          {a.s.pct === false ? (
            <Hero>{a.s.v}</Hero>
          ) : (
            <Hero unit="%" unitKind="title">
              {a.s.v}
            </Hero>
          )}
        </WidgetFrame>
      );
    const chip = <Chip>{a.chip}</Chip>;
    if (size === "M")
      return (
        <WidgetFrame size="M" icon={icon} title={a.title} chip={chip}>
          <Stack gap={a.rows.length > 3 ? 8 : 12}>
            {a.rows.map(([k, p, v, I]) => (
              <MeterRow key={k} k={k} p={p} v={v} lead={I ? <I className="wf-check" /> : undefined} kw={I ? 116 : 108} vw={72} />
            ))}
          </Stack>
        </WidgetFrame>
      );
    return (
      <WidgetFrame size="L" icon={icon} title={a.title} chip={chip} gap={8} footer={<Text kind="caption">{a.foot}</Text>}>
        {a.wells.map((w) => (
          <LimitWell key={w[0]} w={w} />
        ))}
      </WidgetFrame>
    );
  };
  return { icon: a.icon, View };
}

const ClaudeMark = brand("Claude Code");
const CopilotMark = brand("GitHub Copilot");

const AI_FACES: Record<string, Face> = {
  "AI limits": ai({
    icon: KitSparkle16,
    title: "AI limits",
    s: { v: "62", foot: "Claude Code, resets 23:19" },
    chip: "Highest 62%",
    rows: [
      ["Claude Code", 0.62, "62%", ClaudeMark],
      ["Codex", 0.48, "48%", Codex],
      ["Grok Build", 0.62, "62%", Cursor],
      ["GitHub Copilot", 0.61, "61%", CopilotMark],
    ],
    wells: [
      ["Claude Code", "62%", 0.62, "5-hour window, resets at 23:19", ClaudeMark],
      ["Codex", "48%", 0.48, "Weekly, resets Mon 09:00", Codex],
      ["Grok Build", "62%", 0.62, "Monthly, resets 14 Dec", Cursor],
    ],
    foot: "Also tracking GitHub Copilot 61% and Gemini 24%",
  }),
  Grok: ai({
    icon: brand("Grok"),
    title: "Grok",
    s: { v: "38", foot: "Chat, resets 22:40" },
    chip: "SuperGrok",
    rows: [
      ["Chat", 0.38, "38%"],
      ["Images", 0.24, "12 of 50"],
      ["DeepSearch", 0.6, "6 of 10"],
    ],
    wells: [
      ["Chat", "38%", 0.38, "Rolling 2-hour window, resets 22:40"],
      ["Images", "12 of 50", 0.24, "Daily, resets 00:00"],
      ["DeepSearch", "6 of 10", 0.6, "Daily, resets 00:00"],
    ],
    foot: "Assistant usage only. Grok Build has its own widget",
  }),
  DeepSeek: ai({
    icon: brand("DeepSeek"),
    title: "DeepSeek",
    s: { v: "$18.40", pct: false, foot: "Balance, about 45 days left" },
    chip: "Pay as you go",
    rows: [
      ["Balance", 0.74, "$18.40"],
      ["Spent today", 0.41, "$0.41"],
      ["Cache hits", 0.64, "64%"],
    ],
    wells: [
      ["Balance", "$18.40", 0.74, "Of $25.00 topped up on 20 Nov"],
      ["Spent today", "$0.41", 0.41, "1.2M tokens, alert set at $1.00"],
      ["Cache hits", "64%", 0.64, "Cached input costs less per token"],
    ],
    foot: "About 45 days left at this week's pace",
  }),
  ChatGPT: ai({
    icon: brand("OpenAI"),
    title: "ChatGPT",
    s: { v: "56", foot: "Thinking, resets Mon" },
    chip: "Plus plan",
    rows: [
      ["Thinking", 0.56, "112 of 200"],
      ["Deep research", 0.4, "10 of 25"],
      ["Images", 0.18, "18%"],
    ],
    wells: [
      ["Thinking", "112 of 200", 0.56, "Weekly, resets Mon 09:00"],
      ["Deep research", "10 of 25", 0.4, "Monthly, resets 1 Jan"],
      ["Images", "18%", 0.18, "Rolling 3-hour window, resets 22:50"],
    ],
    foot: "Codex limits are in the Codex usage widget",
  }),
  Gemini: ai({
    icon: brand("Gemini"),
    title: "Gemini",
    s: { v: "24", foot: "Pro model, resets 03:00" },
    chip: "AI Pro",
    rows: [
      ["Pro model", 0.24, "24 of 100"],
      ["Deep Research", 0.15, "3 of 20"],
      ["Video", 0.33, "1 of 3"],
    ],
    wells: [
      ["Pro model", "24 of 100", 0.24, "Daily, 76 prompts left"],
      ["Deep Research", "3 of 20", 0.15, "17 reports left today"],
      ["Video", "1 of 3", 0.33, "2 videos left today"],
    ],
    foot: "All three reset at 03:00 your time",
  }),
  "GitHub Copilot": ai({
    icon: CopilotMark,
    title: "GitHub Copilot",
    s: { title: "Copilot", v: "61", foot: "184 of 300 requests" },
    chip: "Pro plan",
    rows: [
      ["Requests", 0.61, "184 of 300"],
      ["Weekly", 0.4, "40%"],
      ["Session", 0.25, "25%"],
    ],
    wells: [
      ["Premium requests", "184 of 300", 0.61, "Monthly, resets 1 Jan at 00:00 UTC"],
      ["Weekly limit", "40%", 0.4, "Resets Mon 19:00"],
      ["Session limit", "25%", 0.25, "This session resets 23:40"],
    ],
    foot: "Extra requests cost $0.04 each. Budget set to $0",
  }),
  Antigravity: ai({
    icon: brand("Antigravity"),
    title: "Antigravity",
    s: { v: "52", foot: "Top pool, refreshes 00:40" },
    chip: "AI Pro",
    rows: [
      ["Gemini models", 0.38, "38%"],
      ["Claude and GPT", 0.52, "52%"],
      ["Weekly", 0.22, "22%"],
    ],
    wells: [
      ["Gemini models", "38%", 0.38, "5-hour quota, refreshes 00:40"],
      ["Claude and GPT", "52%", 0.52, "Shared 5-hour quota, refreshes 00:40"],
      ["Weekly baseline", "22%", 0.22, "Resets Thu 14:10"],
    ],
    foot: "Quota counts work done, not requests",
  }),
  "Devin Desktop": ai({
    icon: brand("Devin"),
    title: "Devin Desktop",
    s: { title: "Devin", v: "55", foot: "Daily quota, resets 00:00" },
    chip: "Pro plan",
    rows: [
      ["Daily", 0.55, "55%"],
      ["Weekly", 0.31, "31%"],
      ["Extra usage", 0, "Off"],
    ],
    wells: [
      ["Daily quota", "55%", 0.55, "Refreshes at 00:00"],
      ["Weekly quota", "31%", 0.31, "Refreshes Mon 00:00"],
      ["Extra usage", "$0.00", 0, "Off. Turn it on to keep going past your quota"],
    ],
    foot: "Tab completions never count toward quota",
  }),
  "Mistral Vibe": ai({
    icon: brand("Mistral"),
    title: "Mistral Vibe",
    s: { v: "44", foot: "Code mode, resets Mon" },
    chip: "Pro plan",
    rows: [
      ["Code", 0.44, "44%"],
      ["Messages", 0.18, "18%"],
      ["Web searches", 0.3, "30%"],
    ],
    wells: [
      ["Code", "44%", 0.44, "Vibe CLI and Code mode, resets Mon"],
      ["Messages", "18%", 0.18, "Chat and Work mode, resets Mon"],
      ["Web searches", "30%", 0.3, "Resets Mon"],
    ],
    foot: "Past the limit, pay as you go at API rates",
  }),
};

/* ---------- Total revenue (319:33518) ---------- */

const STORES: [ReactNode, string, number, string][] = [
  [<BrandLogo key="s" brand="Stripe" className="h-4 w-4 wf-logo" />, "Stripe", 0.58, "$742.00"],
  [<PaddleMark key="p" />, "Paddle", 0.31, "$398.50"],
  [<LemonSqueezyMark key="l" />, "Lemon Squeezy", 0.11, "$144.00"],
];
const REV_DAY = [8, 4, 3, 3, 3, 3, 6, 12, 19, 29, 37, 43, 39, 45, 52, 41, 35, 50, 58, 64, 54, 45].map((x) => x / 64);

function TotalRevenue({ size }: V) {
  const icon = <KitCash16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Total revenue" footer={<Text kind="caption">Today, from 3 stores</Text>}>
        <Stack gap={8}>
          <Hero>$1,284</Hero>
          <Chip tone="up">12%</Chip>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Total revenue"
        chip={<Chip tone="up">12% vs last Sat</Chip>}
        footer={
          <Row gap={16}>
            {STORES.map(([l, n, , v]) => (
              <Row key={n} gap={4}>
                {l}
                <Text>{v}</Text>
              </Row>
            ))}
          </Row>
        }
      >
        <Hero unit="today">$1,284.50</Hero>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Total revenue"
      chip={<Segmented items={["Today", "Month"]} />}
      footer={<Note icon={KitCalendar16}>December so far $6,912, from 3 stores</Note>}
    >
      <Row between>
        <Hero>$1,284.50</Hero>
        <Chip tone="up">12%</Chip>
      </Row>
      <Bars v={REV_DAY} h={64} gap={4} radius={2} />
      <Stack gap={8}>
        {STORES.map(([l, n, p, v]) => (
          <MeterRow key={n} k={n} lead={l} p={p} v={v} kw={130} vw={60} />
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Shopify orders (319:33777) ---------- */

const Shopify = brand("Shopify");
const ORDERS: [string, string, string, boolean][] = [
  ["Linen tote", "#1048, 4 min ago", "$64", false],
  ["Waxed canvas apron", "#1047, 26 min ago", "$92", false],
  ["Beeswax wraps, set of 3", "#1046, 41 min ago", "$28", true],
  ["Linen napkins, set of 4", "#1045, 1h ago", "$46", true],
];

function ShopifyOrders({ size }: V) {
  const icon = <Shopify />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Orders" footer={<Text kind="caption">Today, 3 still to send</Text>}>
        <Hero>27</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Shopify orders" chip={<Chip>Fernhill Goods</Chip>}>
        <Row between align="baseline">
          <Hero unit="orders today">27</Hero>
          <Text kind="title" tone="primary">
            $2,148
          </Text>
        </Row>
        <Well row pad={12} padY={8} gap={8}>
          <Glyph icon={KitCart16} />
          <Stack gap={0} grow>
            <Text tone="primary">Linen tote, #1048</Text>
            <Text kind="caption">$64.00, 4 min ago</Text>
          </Stack>
          <Chip tone="warning">To send</Chip>
        </Well>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Shopify orders" chip={<Chip>Today</Chip>} footer={<Note icon={KitCart16}>3 to send before Monday&apos;s 12:00 pickup</Note>}>
      <StatWells
        pad={8}
        items={[
          ["Orders", "27"],
          ["Sales", "$2,148"],
          ["To send", "3"],
        ]}
      />
      <Stack gap={8}>
        {ORDERS.map(([n, sub, v, sent]) => (
          <Row key={n} gap={8}>
            <Stack gap={0} grow>
              <Text tone="primary">{n}</Text>
              <Text kind="caption">{sub}</Text>
            </Stack>
            <Text tone="primary">{v}</Text>
            <span style={{ width: 72, display: "flex", justifyContent: "flex-end" }}>
              <Chip tone={sent ? "success" : "warning"}>{sent ? "Sent" : "To send"}</Chip>
            </span>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Site visitors (319:34028) ---------- */

const VISITS = [17, 10, 6, 4, 3, 5, 11, 24, 37, 44, 47, 54, 57, 49, 55, 60, 53, 47, 58, 64, 62, 51].map((x) => x / 64);

function TopList({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <Stack gap={4}>
      <Text kind="caption">{title}</Text>
      {rows.map(([k, v]) => (
        <Row key={k} between>
          <Text tone="primary" truncate>
            {k}
          </Text>
          <Text>{v}</Text>
        </Row>
      ))}
    </Stack>
  );
}

function SiteVisitors({ size }: V) {
  const icon = <Plausible />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Visitors" footer={<Text kind="caption">1,906 so far today</Text>}>
        <Hero unit="now">42</Hero>
      </WidgetFrame>
    );
  const chip = <Chip tone="success">42 now</Chip>;
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Site visitors" chip={chip}>
        <Row between>
          <Hero unit="today">1,906</Hero>
          <Chip tone="up">8%</Chip>
        </Row>
        <Area pts={VISITS} />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Site visitors" chip={chip}>
      <Row between>
        <Hero unit="today">1,906</Hero>
        <Chip tone="up">8% vs last Sat</Chip>
      </Row>
      <Bars v={VISITS} h={64} gap={4} radius={2} />
      <TopList
        title="Top pages"
        rows={[
          ["/", "612"],
          ["/journal/washing-linen", "344"],
          ["/shop/linen-tote", "201"],
        ]}
      />
    </WidgetFrame>
  );
}

/* ---------- Search Console (320:33526) ---------- */

const SearchConsole = brand("Search Console");
const CLICKS = [0.3, 0.36, 0.32, 0.44, 0.4, 0.5, 0.46, 0.58, 0.54, 0.62, 0.6, 0.72, 0.7, 0.8];

function SearchConsoleFace({ size }: V) {
  const icon = <SearchConsole />;
  const foot = <Text kind="caption">Google data up to Thu 3 Dec</Text>;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Clicks"
        footer={
          <Row gap={8}>
            <Chip tone="up">9%</Chip>
            <Text kind="caption">Last 28 days</Text>
          </Row>
        }
      >
        <Hero>2,184</Hero>
      </WidgetFrame>
    );
  const chip = <Chip>28 days</Chip>;
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Search Console" chip={chip} footer={foot}>
        <StatWells
          pad={8}
          items={[
            ["Clicks", "2,184"],
            ["Shown", "88.2K"],
            ["Position", "14.3"],
          ]}
        />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Search Console" chip={chip} footer={foot}>
      <Row between>
        <Hero unit="clicks">2,184</Hero>
        <Chip tone="up">9%</Chip>
      </Row>
      <Area pts={CLICKS} h={44} />
      <TopList
        title="Top searches"
        rows={[
          ["how to wash linen", "397"],
          ["linen tote bag", "268"],
          ["waxed canvas apron care", "151"],
        ]}
      />
    </WidgetFrame>
  );
}

/* ---------- Supabase usage (320:33749) ---------- */

const Supabase = brand("Supabase");
const PLAN: [string, number, string, Tone][] = [
  ["Database", 0.82, "412 of 500 MB", "warn"],
  ["Storage", 0.6, "0.6 of 1 GB", "accent"],
  ["Egress", 0.42, "2.1 of 5 GB", "accent"],
];

function PlanRows() {
  return (
    <Stack gap={8}>
      {PLAN.map(([k, p, v, t]) => (
        <MeterRow key={k} k={k} p={p} v={v} tone={t} kw={64} vw={92} />
      ))}
    </Stack>
  );
}

function SupabaseUsage({ size }: V) {
  const icon = <Supabase />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Database"
        footer={
          <Stack gap={4} grow>
            <Meter p={0.82} tone="warn" />
            <Text kind="caption">82% of 500 MB</Text>
          </Stack>
        }
      >
        <Hero unit="MB">412</Hero>
      </WidgetFrame>
    );
  const chip = <Chip>fernhill-shop</Chip>;
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Supabase" chip={chip} footer={<Note icon={KitAlertTriangle16}>Database 82% full. Usage resets 14 Dec</Note>}>
        <PlanRows />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Supabase" chip={chip} footer={<Text kind="caption">Usage resets with your plan on 14 Dec</Text>}>
      <Row between>
        <Hero unit="requests today" unitKind="label">
          48.2K
        </Hero>
        <Chip tone="success">Healthy</Chip>
      </Row>
      <Area pts={[0.4, 0.46, 0.42, 0.55, 0.5, 0.62, 0.58, 0.66, 0.6, 0.7, 0.68, 0.74]} h={40} />
      <PlanRows />
    </WidgetFrame>
  );
}

/* ---------- LeetCode streak (320:34240) ---------- */

const LeetCode = brand("LeetCode");
const LEET = ["var(--wf-well-strong)", "color-mix(in srgb, var(--wf-mark) 30%, transparent)", "color-mix(in srgb, var(--wf-mark) 55%, transparent)", "color-mix(in srgb, var(--wf-mark) 78%, transparent)", "var(--wf-mark)"];

function Solved() {
  return (
    <Row gap={16}>
      {(
        [
          ["up", "Easy", "182"],
          ["warn", "Medium", "241"],
          ["down", "Hard", "63"],
        ] as const
      ).map(([t, k, v]) => (
        <Row key={k} gap={4}>
          <Dot d={8} tone={t} />
          <Text>{k}</Text>
          <Text tone="primary">{v}</Text>
        </Row>
      ))}
    </Row>
  );
}

function LeetCodeStreak({ size }: V) {
  const icon = <LeetCode />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="LeetCode" footer={<Text kind="caption">Solved 2 today</Text>}>
        <Hero unit="days">46</Hero>
      </WidgetFrame>
    );
  const chip = <Chip tone="success">Done today</Chip>;
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="LeetCode streak" chip={chip} footer={<Solved />}>
        <Hero unit="day streak">46</Hero>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="LeetCode streak" chip={chip} footer={<Solved />}>
      <Row between>
        <Hero unit="day streak">46</Hero>
        <Text>Best 71 days</Text>
      </Row>
      <Stack gap={4}>
        <Contrib cols={18} cell={13} gap={4} palette={LEET} seed={5} />
        <Text kind="caption">Last 18 weeks, today is the last square</Text>
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- The category ---------- */

export const BUILDERS: Record<string, Face> = {
  "Dev servers": { icon: KitServer16, icon20: KitServer20, View: DevServers },
  "Vercel deploys": { icon: Vercel, View: VercelDeploys },
  "Docker containers": { icon: Docker, View: DockerContainers },
  "GitHub PRs": { icon: GitHub, View: GitHubPRs },
  "GitHub CI": { icon: GitHub, View: GitHubCI },
  "GitHub stars": { icon: GitHub, View: GitHubStars },
  "Netlify deploys": { icon: Netlify, View: NetlifyDeploys },
  "Codex usage": { icon: Codex, View: CodexUsage },
  "Grok Build": { icon: Cursor, View: GrokBuild },
  "API spend": { icon: KitCash16, icon20: KitCash20, View: ApiSpend },
  "Jira tickets": { icon: Jira, View: JiraTickets },
  "Linear issues": { icon: Linear, View: LinearIssues },
  "Slack unread": { icon: Slack, View: SlackUnread },
  "Next meeting": { icon: Meet, View: NextMeeting },
  "Stripe revenue": { icon: Stripe, View: StripeRevenue },
  "Live users": { icon: Plausible, View: LiveUsers },
  "Product Hunt rank": { icon: PH, View: ProductHunt },
  "Sentry errors": { icon: Sentry, View: SentryErrors },
  "Uptime status": { icon: KitGlobe16, icon20: KitGlobe20, View: Uptime },
  "Total revenue": { icon: KitCash16, icon20: KitCash20, View: TotalRevenue },
  "Shopify orders": { icon: Shopify, View: ShopifyOrders },
  "Site visitors": { icon: Plausible, View: SiteVisitors },
  "Search Console": { icon: SearchConsole, View: SearchConsoleFace },
  "Supabase usage": { icon: Supabase, View: SupabaseUsage },
  "LeetCode streak": { icon: LeetCode, View: LeetCodeStreak },
  ...AI_FACES,
};
