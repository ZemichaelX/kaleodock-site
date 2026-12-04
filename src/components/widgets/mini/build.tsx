"use client";

/**
 * Builders: sample numbers, drawn like the real thing, with real service
 * logos (public/logos). Brand colours stay where people know them: GitHub's
 * contribution greens and Claude Code's terracotta. Everything else uses the
 * scene accent.
 */

import type { ReactNode } from "react";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import { T } from "@/components/widgets/ui";
import type { Brand } from "@/lib/widgetCatalog";
import { BAD, Badge, Bar, Bars, Cap, Change, Dot, MUTED, OK, Rows, Spark, Stats, Val, WARN, type Row, type Z } from "./parts";
import { JoinButton, KV, KVSmall, LTop, MSplit } from "./kinds";

export type BuildId =
  | "claude"
  | "codex"
  | "cursor"
  | "grok"
  | "spend"
  | "prs"
  | "ci"
  | "streak"
  | "stars"
  | "vercel"
  | "netlify"
  | "devservers"
  | "docker"
  | "jira"
  | "linear"
  | "slack"
  | "meeting"
  | "stripe"
  | "live"
  | "ph"
  | "sentry"
  | "uptime";

/** Claude's terracotta, for the Claude Code usage bars. */
const CLAUDE = "#D97757";

/** Usage against limits: the reading on the left, the limits on the right. */
function Quota({ v, s, rows, z, tone, week }: { v: string; s: string; rows: [string, number, string][]; z: Z; tone?: string; week?: string }) {
  if (z === "s")
    return (
      <span className="flex w-full min-w-0 flex-col gap-2">
        <Val v={rows[0][2]} s={rows[0][0]} z="s" tone={undefined} />
        <Bar p={rows[0][1]} tone={tone} />
      </span>
    );
  const limits = (
    <span className="flex w-full min-w-0 flex-col gap-2.5">
      {rows.slice(0, 2).map(([l, p, r]) => (
        <span key={l} className="flex min-w-0 flex-col gap-1">
          <span className={`flex justify-between gap-2 ${T.label}`}>
            <span className={`${T.ink2} truncate`}>{l}</span>
            <span className={`${T.ink} ${T.num} shrink-0 font-semibold`}>{r}</span>
          </span>
          <Bar p={p} tone={tone} />
        </span>
      ))}
    </span>
  );
  if (z === "m") return <MSplit left={<Val v={v} s={s} z="m" />} right={limits} />;
  return (
    <LTop
      top={
        <span className="flex flex-col gap-3">
          <Val v={v} s={s} z="l" />
          {limits}
        </span>
      }
      foot={
        week && (
          <span className="flex flex-col gap-1.5">
            <Cap>{week}</Cap>
            <Bars seed={13} n={7} h={44} labels={["M", "T", "W", "T", "F", "S", "S"]} tone={tone} />
          </span>
        )
      }
    />
  );
}

/** A contribution graph, in GitHub's greens (--gh-0 to --gh-4 in globals.css, light and dark): weeks across, days down, darker for busier days. */
function Contrib({ weeks, cell, gap }: { weeks: number; cell: number; gap: number }) {
  const lv = (w: number, d: number) => {
    const y = 0.5 + 0.3 * Math.sin(w * 1.3 + d * 0.7) + 0.25 * Math.sin(w * 0.4 + d * 2.1);
    // The streak: the last three weeks are never empty.
    if (w >= weeks - 3) return Math.max(1, Math.min(4, Math.round(y * 4)));
    return Math.max(0, Math.min(4, Math.round(y * 4.4 - 0.8)));
  };
  return (
    <span className="wq-gh grid shrink-0" style={{ gridTemplateColumns: `repeat(${weeks}, ${cell}px)`, gridTemplateRows: `repeat(7, ${cell}px)`, gridAutoFlow: "column", gap }}>
      {Array.from({ length: weeks * 7 }, (_, i) => {
        const l = lv(Math.floor(i / 7), i % 7);
        return <span key={i} className="block rounded-[2px]" style={{ background: `var(--gh-${l})` }} />;
      })}
    </span>
  );
}

/** Thirty days of checks, one bar each. */
function UptimeBars({ n = 30, h }: { n?: number; h: number }) {
  return (
    <span className="flex w-full items-stretch gap-[2px]" style={{ height: h }}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="block flex-1 rounded-[2px]" style={{ background: i === n - 9 ? WARN : OK, opacity: i === n - 9 ? 1 : 0.8 }} />
      ))}
    </span>
  );
}

function Join({ brand, big }: { brand: Brand; big?: boolean }) {
  return (
    <JoinButton v="Join" big={big}>
      <span className="grid h-4 w-4 place-items-center rounded-[4px] bg-[#F6F3EC]">
        <BrandLogo brand={brand} className="h-3 w-3" />
      </span>
    </JoinButton>
  );
}

const DEPLOYS: Row[] = [
  { l: "main", tag: "Production", r: "2m", c: OK, sub: "Fix dock overflow on 4K" },
  { l: "feat/widgets-page", r: "40s", c: WARN, sub: "Building" },
  { l: "fix/dock-overflow", r: "1h", c: OK, sub: "Preview ready" },
  { l: "chore/deps", r: "3h", c: BAD, sub: "Build failed" },
  { l: "main", tag: "Production", r: "5h", c: OK, sub: "Scene hotkeys" },
];

const SERVERS: Row[] = [
  { l: ":3000  next dev", r: "Open", c: OK, mono: true },
  { l: ":5173  vite", r: "Open", c: OK, mono: true },
  { l: ":5432  postgres", r: "TCP", c: OK, mono: true },
  { l: ":6379  redis", r: "TCP", c: OK, mono: true },
  { l: ":8080  api", r: "Stopped", c: MUTED, mono: true },
  { l: ":9229  node debug", r: "Open", c: OK, mono: true },
];

/** A big number over a sparkline (stars, revenue, live users). */
function Trend({ v, s, seed, z, extra, sTop, foot, tone }: { v: string; s: string; seed: number; z: Z; extra?: ReactNode; sTop?: string; foot?: ReactNode; tone?: string }) {
  if (z === "s")
    return (
      <span className="flex w-full min-w-0 flex-col gap-1.5">
        <Val v={v} s={sTop ?? s} z="s" />
        {extra}
      </span>
    );
  if (z === "m")
    return (
      <MSplit
        align="items-end"
        left={
          <span className="flex flex-col gap-1">
            <Val v={v} s={s} z="m" />
            {extra}
          </span>
        }
        right={<Spark seed={seed} n={18} h={56} tone={tone} />}
      />
    );
  return (
    <span className="flex h-full w-full min-w-0 flex-col">
      <span className="flex items-end justify-between gap-3">
        <Val v={v} s={s} z="l" />
        <span className="pb-1">{extra}</span>
      </span>
      <span className="mt-3 flex min-h-0 flex-1 items-center">
        <Spark seed={seed} n={28} grid h={80} tone={tone} />
      </span>
      {foot && <span className="mt-3">{foot}</span>}
    </span>
  );
}

export function Build({ id, z }: { id: BuildId; z: Z }): ReactNode {
  const s = z === "s";
  const l = z === "l";
  switch (id) {
    case "claude":
      return (
        <Quota
          v="1.4M"
          s="tokens today"
          tone={CLAUDE}
          week="Tokens, last 7 days"
          rows={[
            ["5-hour block", 0.62, "62%"],
            ["This week", 0.38, "38%"],
          ]}
          z={z}
        />
      );
    case "codex":
      return (
        <Quota
          v="41%"
          s="of your 5-hour limit"
          week="Use, last 7 days"
          rows={[
            ["5-hour limit", 0.41, "41%"],
            ["Weekly limit", 0.18, "18%"],
          ]}
          z={z}
        />
      );
    case "cursor":
      return (
        <Quota
          v="312"
          s="requests left"
          week="Requests, last 7 days"
          rows={[
            ["Used this month", 0.38, "188 of 500"],
            ["Month so far", 0.7, "resets 11 Dec"],
          ]}
          z={z}
        />
      );
    case "grok": {
      const steps = (
        <span className="grid w-full grid-cols-5 gap-1">
          {[1, 1, 0.5, 0, 0].map((p, i) => (
            <span key={i} className="block h-1 rounded-full" style={{ background: p ? "var(--accent)" : "rgb(var(--ink-rgb) / 0.14)", opacity: p === 0.5 ? 0.55 : 1 }} />
          ))}
        </span>
      );
      if (s)
        return (
          <span className="flex w-full flex-col items-start gap-2">
            <Badge c="var(--accent)" v="Running" />
            <span className={`${T.label} ${T.ink2}`}>Step 3 of 5</span>
            {steps}
          </span>
        );
      const head = (
        <span className="flex w-full min-w-0 items-start justify-between gap-3">
          <span className="flex min-w-0 flex-col">
            <span className={`${T.title} ${T.ink} truncate`}>Add rate limits to the API</span>
            <span className={`${T.label} ${T.ink2}`}>Step 3 of 5, editing 4 files</span>
          </span>
          <Badge c="var(--accent)" v="Running" />
        </span>
      );
      if (!l)
        return (
          <span className="flex w-full flex-col gap-3">
            {head}
            {steps}
          </span>
        );
      return (
        <LTop
          top={
            <span className="flex flex-col gap-3">
              {head}
              {steps}
            </span>
          }
          foot={
            <Rows
              z="l"
              n={5}
              rows={[
                { l: "Read the routes", r: "done", c: OK },
                { l: "Plan the change", r: "done", c: OK },
                { l: "Edit 4 files", r: "now", c: "var(--accent)" },
                { l: "Run the tests", c: MUTED },
                { l: "Open a pull request", c: MUTED },
              ]}
            />
          }
        />
      );
    }
    case "spend": {
      const split = (
        <Rows
          z="m"
          n={2}
          rows={[
            { l: "Anthropic", r: "$18.40", brand: "Anthropic" },
            { l: "OpenAI", r: "$6.12", brand: "OpenAI" },
          ]}
        />
      );
      if (s) return <Val v="$24.52" s="API spend today" z="s" />;
      if (z === "m") return <MSplit left={<Val v="$24.52" s="today" z="m" />} right={split} />;
      return (
        <LTop
          top={
            <span className="flex flex-col gap-3">
              <span className="flex items-end justify-between gap-3">
                <Val v="$24.52" s="today" z="l" />
                <span className={`${T.label} ${T.ink2} pb-1 text-right`}>
                  This month
                  <br />
                  <b className={`${T.ink} ${T.num} font-semibold`}>$412.80</b>
                </span>
              </span>
              {split}
            </span>
          }
          mid={<Spark seed={14} n={24} grid h={80} />}
        />
      );
    }
    case "prs": {
      const rows: Row[] = [
        { l: "#482 Fix dock overflow", r: "Review", c: WARN },
        { l: "#479 Widgets page", r: "Approved", c: OK },
        { l: "#477 Scene hotkeys", r: "Draft", c: MUTED },
        { l: "#471 Bump deps", r: "Changes", c: BAD },
      ];
      if (s) return <Val v="4 open" s="2 need your review" z="s" />;
      if (z === "m") return <MSplit left={<Val v="4" s="open, 2 to review" z="m" />} right={<Rows rows={rows} z="s" n={3} />} />;
      return <LTop top={<Val v="4 open" s="2 need your review" z="l" />} foot={<Rows rows={rows} z="l" n={4} lines />} />;
    }
    case "ci": {
      const jobs: Row[] = [
        { l: "build", r: "1m 12s", c: OK },
        { l: "test", r: "2m 40s", c: OK },
        { l: "lint", r: "18s", c: OK },
        { l: "e2e", r: "4m 02s", c: OK },
      ];
      if (s)
        return (
          <span className="flex flex-col items-start gap-2">
            <Badge c={OK} v="Passing" />
            <span className={`${T.label} ${T.ink2}`}>main, 3 min ago</span>
          </span>
        );
      if (z === "m")
        return (
          <MSplit
            left={
              <span className="flex flex-col items-start gap-2">
                <Badge c={OK} v="Passing" big />
                <span className={`${T.label} ${T.ink2}`}>main, 3 min ago</span>
              </span>
            }
            right={<Rows rows={jobs} z="s" n={3} />}
          />
        );
      return <LTop top={<Val v="Passing" s="main, 3 min ago, 8m 50s" z="l" />} foot={<Rows rows={jobs} z="l" n={4} lines />} />;
    }
    case "streak":
      if (s)
        return (
          <span className="flex flex-col gap-1.5">
            <Val v="23 days" z="s" />
            <Contrib weeks={11} cell={8} gap={2} />
          </span>
        );
      if (z === "m")
        return (
          <span className="flex w-full min-w-0 items-center gap-5">
            <Val v="23" s="day streak" z="m" className="shrink-0" />
            <span className="min-w-0 overflow-hidden">
              <Contrib weeks={16} cell={10} gap={2} />
            </span>
          </span>
        );
      return (
        <LTop
          top={<Val v="23 days" s="streak, 1,412 this year" z="l" />}
          mid={
            <span className="flex justify-center overflow-hidden">
              <Contrib weeks={22} cell={11} gap={2.5} />
            </span>
          }
          foot={<Cap right="More">Less</Cap>}
        />
      );
    case "stars":
      return (
        <Trend
          v="1,284"
          s="stars"
          sTop="+12 this week"
          seed={15}
          z={z}
          extra={!s && <Change v="+12 this week" big={l} />}
          foot={
            <Stats
              items={[
                ["Forks", "96"],
                ["Watchers", "31"],
                ["Issues", "14"],
              ]}
            />
          }
        />
      );
    case "vercel":
    case "netlify": {
      const word = id === "netlify" ? "Published" : "Ready";
      const rows = id === "netlify" ? DEPLOYS.map((r) => (r.tag ? { ...r, tag: "Published" } : r)) : DEPLOYS;
      if (s)
        return (
          <span className="flex flex-col items-start gap-2">
            <Badge c={OK} v={word} />
            <span className={`${T.label} ${T.ink2}`}>Production, {id === "netlify" ? "6m" : "2m"} ago</span>
          </span>
        );
      if (z === "m") return <Rows rows={rows} z="m" n={3} />;
      return <Rows rows={rows} z="l" n={4} lines />;
    }
    case "devservers":
      if (s)
        return (
          <span className="flex min-w-0 flex-col gap-1">
            <Val v="5 running" z="s" />
            <span className={`${T.label} ${T.ink2} truncate font-mono`}>:3000 :5173 :5432</span>
          </span>
        );
      return <Rows rows={SERVERS} z={z} n={l ? 6 : 3} />;
    case "docker": {
      const rows: Row[] = [
        { l: "web", r: "0.4%", c: OK },
        { l: "api", r: "2.1%", c: OK },
        { l: "postgres", r: "0.8%", c: OK },
        { l: "redis", r: "0.1%", c: OK },
        { l: "worker", r: "12%", c: OK },
        { l: "mailpit", r: "Exited", c: MUTED },
      ];
      if (s) return <Val v="5 up" s="1 stopped" z="s" />;
      if (z === "m") return <MSplit left={<Val v="5 up" s="1 stopped" z="m" />} right={<Rows rows={rows} z="s" n={3} />} />;
      return (
        <LTop
          top={
            <span className="flex min-w-0 items-end justify-between gap-3">
              <Val v="5 up" s="1 stopped" z="l" />
              <span className={`${T.label} ${T.ink2} ${T.num} shrink-0 whitespace-nowrap pb-0.5`}>CPU 15%, 1.9 GB</span>
            </span>
          }
          foot={<Rows rows={rows} z="l" n={6} />}
        />
      );
    }
    case "jira":
    case "linear": {
      const rows: Row[] =
        id === "jira"
          ? [
              { l: "KD-142 Overflow on 4K", tag: "In progress", c: "#3F7FD8" },
              { l: "KD-139 Tray drag lag", tag: "To do", c: MUTED },
              { l: "KD-131 Night wallpaper", tag: "Review", c: WARN },
              { l: "KD-128 Docs for codes", tag: "To do", c: MUTED },
            ]
          : [
              { l: "ENG-212 Search ranking", tag: "Urgent", c: BAD },
              { l: "ENG-209 Cache weather", tag: "High", c: WARN },
              { l: "ENG-204 Tray empty state", tag: "Medium", c: "#3F7FD8" },
              { l: "ENG-198 Dock spacing", tag: "Low", c: MUTED },
            ];
      const v = id === "jira" ? "6 tickets" : "4 issues";
      const sub = id === "jira" ? "assigned to you" : "in this cycle";
      if (s) return <Val v={v} s={sub} z="s" />;
      if (z === "m") return <Rows rows={rows} z="m" n={3} />;
      return (
        <LTop
          top={
            <span className="flex flex-col gap-3">
              <Val v={v} s={sub} z="m" />
              <span className="flex flex-col gap-1.5">
                <Cap right="4 days left">{id === "jira" ? "Sprint 14" : "Cycle 9"}</Cap>
                <Bar p={0.58} />
              </span>
            </span>
          }
          foot={<Rows rows={rows} z="l" n={4} lines />}
        />
      );
    }
    case "slack": {
      const rows: Row[] = [
        { l: "# launch", r: "3", c: "var(--accent)" },
        { l: "# design", r: "2", c: "var(--accent)" },
        { l: "Sami", r: "2", c: OK },
        { l: "# random", c: MUTED },
        { l: "# support", c: MUTED },
      ];
      if (s) return <Val v="7 unread" s="2 mentions" z="s" />;
      if (z === "m") return <MSplit left={<Val v="7" s="unread, 2 mentions" z="m" />} right={<Rows rows={rows} z="s" n={3} />} />;
      return <LTop top={<Val v="7 unread" s="2 mentions, 3 channels" z="l" />} foot={<Rows rows={rows} z="l" n={4} lines />} />;
    }
    case "meeting":
      if (s)
        return (
          <span className="flex w-full flex-col items-start gap-2">
            <Val v="in 6 min" s="Design review" z="s" />
            <Join brand="Google Meet" />
          </span>
        );
      {
        const head = (
          <span className="flex w-full min-w-0 items-center gap-3">
            <span className="w-[3px] shrink-0 self-stretch rounded-full bg-[var(--accent)]" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className={`${T.d24} ${T.ink} truncate`}>Design review</span>
              <span className={`${T.label} ${T.ink2} ${T.num} truncate`}>11:00, in 6 min</span>
            </span>
            <Join brand="Google Meet" big />
          </span>
        );
        if (z === "m") return head;
        return (
          <LTop
            top={head}
            mid={
              <span className={`${T.label} ${T.ink2} flex items-center gap-2`}>
                <span className="flex">
                  {["#E8558B", "#4F8BE0", "#F2B45A", "#4FBF8A"].map((c, i) => (
                    <span key={c} className={`block h-7 w-7 rounded-full shadow-[0_0_0_2px_var(--cat-face,var(--page))] ${i ? "-ml-2" : ""}`} style={{ background: c }} />
                  ))}
                </span>
                Jo, Sami and 2 more
              </span>
            }
            foot={
              <span className="flex flex-col gap-1.5">
                <Cap>Later today</Cap>
                <Rows
                  z="l"
                  n={3}
                  lines
                  rows={[
                    { l: "14:00  Investor call", r: "Zoom", brand: "Zoom" },
                    { l: "16:30  Sprint review", r: "Teams", brand: "Microsoft Teams" },
                    { l: "Tomorrow  Standup", r: "Meet", brand: "Google Meet" },
                  ]}
                />
              </span>
            }
          />
        );
      }
    case "stripe":
      return (
        <Trend
          v="$1,284"
          s="revenue today"
          seed={16}
          z={z}
          extra={!s && <Change v="+3.2% MRR" big={l} />}
          foot={
            <Stats
              items={[
                ["MRR", "$8,420"],
                ["Customers", "312"],
                ["Refunds", "1"],
              ]}
            />
          }
        />
      );
    case "live":
      if (s)
        return (
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2">
              <Dot c={OK} ring />
              <span className={`${T.d24} ${T.ink}`}>38</span>
            </span>
            <span className={`${T.label} ${T.ink2}`}>on the site now</span>
          </span>
        );
      if (z === "m")
        return (
          <MSplit
            align="items-end"
            left={
              <span className="flex flex-col">
                <span className="flex items-center gap-2">
                  <Dot c={OK} ring size={10} />
                  <span className={`${T.d32} ${T.ink}`}>38</span>
                </span>
                <span className={`${T.label} ${T.ink2}`}>on the site now</span>
              </span>
            }
            right={<Spark seed={17} n={18} h={56} />}
          />
        );
      return (
        <LTop
          top={
            <span className="flex items-center gap-3">
              <Dot c={OK} ring size={12} />
              <Val v="38" s="on the site now" z="l" />
            </span>
          }
          foot={
            <Rows
              z="l"
              n={4}
              lines
              rows={[
                { l: "/", r: "21" },
                { l: "/pricing", r: "9" },
                { l: "/docs/setup", r: "5" },
                { l: "/blog/launch", r: "3" },
              ]}
            />
          }
        />
      );
    case "ph":
      if (s) return <Val v="#4 today" s="312 upvotes" z="s" />;
      if (z === "m")
        return (
          <MSplit
            left={<Val v="#4" s="Product of the day" z="m" />}
            right={
              <KVSmall
                d={[
                  ["Upvotes", "312"],
                  ["Comments", "48"],
                ]}
              />
            }
          />
        );
      return (
        <LTop
          top={<Val v="#4" s="Product of the day" z="l" />}
          mid={<Spark seed={18} n={24} grid h={64} />}
          foot={
            <Stats
              items={[
                ["Upvotes", "312"],
                ["Comments", "48"],
                ["Followers", "1,040"],
              ]}
            />
          }
        />
      );
    case "sentry": {
      const rows: Row[] = [
        { l: "TypeError: x is undefined", r: "24", c: BAD, mono: true },
        { l: "Fetch failed /api/weather", r: "12", c: WARN, mono: true },
        { l: "ChunkLoadError", r: "5", c: WARN, mono: true },
        { l: "ResizeObserver loop", r: "1", c: MUTED, mono: true },
      ];
      if (s) return <Val v="3 new" s="issues, last hour" z="s" />;
      if (z === "m") return <Rows rows={rows} z="m" n={3} />;
      return <LTop top={<Val v="3 new" s="issues in the last hour, 41 events" z="l" />} foot={<Rows rows={rows} z="l" n={4} lines />} />;
    }
    case "uptime":
      if (s)
        return (
          <span className="flex w-full flex-col gap-2">
            <Val v="99.98%" s="last 30 days" z="s" />
            <UptimeBars n={20} h={12} />
          </span>
        );
      if (z === "m")
        return (
          <span className="flex w-full flex-col gap-2.5">
            <span className="flex items-end justify-between gap-3">
              <Val v="99.98%" s="last 30 days" z="m" />
              <Badge c={OK} v="All up" />
            </span>
            <UptimeBars h={16} />
          </span>
        );
      return (
        <LTop
          top={
            <span className="flex flex-col gap-3">
              <span className="flex items-end justify-between gap-3">
                <Val v="99.98%" s="last 30 days" z="l" />
                <Badge c={OK} v="All up" />
              </span>
              <UptimeBars h={28} />
            </span>
          }
          foot={
            <KV
              d={[
                ["Website", "142 ms"],
                ["API", "88 ms"],
                ["Checkout", "210 ms"],
              ]}
            />
          }
        />
      );
  }
}
