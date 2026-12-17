"use client";

import { KitAlertCircle16 } from "@/components/icons/kitset/KitAlertCircle16";
import { KitArrowLeft16 } from "@/components/icons/kitset/KitArrowLeft16";
import { KitCheckboxBlank16 } from "@/components/icons/kitset/KitCheckboxBlank16";
import { KitChevronDown12 } from "@/components/icons/kitset/KitChevronDown12";
import { KitComment16 } from "@/components/icons/kitset/KitComment16";
import { KitCursor16 } from "@/components/icons/kitset/KitCursor16";
import { KitEdit16 } from "@/components/icons/kitset/KitEdit16";
import { KitFileText16 } from "@/components/icons/kitset/KitFileText16";
import { KitFrame16 } from "@/components/icons/kitset/KitFrame16";
import { KitGrid16 } from "@/components/icons/kitset/KitGrid16";
import { KitMoreHorizontal16 } from "@/components/icons/kitset/KitMoreHorizontal16";
import { KitPuzzle16 } from "@/components/icons/kitset/KitPuzzle16";
import { KitShapes16 } from "@/components/icons/kitset/KitShapes16";
import { KitSidebarLeft16 } from "@/components/icons/kitset/KitSidebarLeft16";
import { KitText16 } from "@/components/icons/kitset/KitText16";
import { KitAdd16 } from "@/components/icons/kitset/KitAdd16";
import { KitAlertTriangle16 } from "@/components/icons/kitset/KitAlertTriangle16";
import { KitArrowRight16 } from "@/components/icons/kitset/KitArrowRight16";
import { KitBranch16 } from "@/components/icons/kitset/KitBranch16";
import { KitBranch20 } from "@/components/icons/kitset/KitBranch20";
import { KitBug20 } from "@/components/icons/kitset/KitBug20";
import { KitChevronRight12 } from "@/components/icons/kitset/KitChevronRight12";
import { KitCode16 } from "@/components/icons/kitset/KitCode16";
import { KitEyedropper16 } from "@/components/icons/kitset/KitEyedropper16";
import { KitPlay16 } from "@/components/icons/kitset/KitPlay16";
import { KitSearch16 } from "@/components/icons/kitset/KitSearch16";
import { KitSearch20 } from "@/components/icons/kitset/KitSearch20";
import { KitSync16 } from "@/components/icons/kitset/KitSync16";
import { Fragment, useState, type ReactNode } from "react";
import { AppIcon } from "@/components/icons";
import { series } from "@/lib/live";
import { useTick } from "@/lib/state";
import { Art, paintBanner, paintCover, type Cover } from "./art";

/* ====================================================================== */
/* Title bars                                                              */
/* ====================================================================== */

export function VsCodeTitle() {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-3 pl-2.5 text-[12px] text-[#CCCCCC]">
      <AppIcon app="vscode" size={16} onDark />
      {["File", "Edit", "Selection", "View", "Go", "Run", "…"].map((m, i) => (
        <span key={m} className={i > 3 ? "hidden @min-[620px]/win:inline" : "hidden @min-[480px]/win:inline"}>
          {m}
        </span>
      ))}
      <span className="mx-auto flex h-[22px] min-w-0 items-center gap-1.5 rounded-[6px] border border-[#3C3C3C] bg-[#252526] px-2.5 text-[11.5px] text-[#9D9D9D] @min-[480px]/win:w-[210px]">
        <KitSearch16 style={{ width: 13, height: 13 }} className="shrink-0" />
        <span className="truncate">kaleo-site</span>
      </span>
    </span>
  );
}

export function TerminalTitle() {
  return (
    <span className="flex h-8 min-w-0 items-end gap-1 pl-2 text-[12px]">
      <span className="flex h-[26px] min-w-0 max-w-[180px] items-center gap-2 rounded-t-[8px] bg-[#0C0C0C] px-2.5 text-[#E6E6E6]">
        <span className="grid h-3.5 w-3.5 shrink-0 place-items-center rounded-[2px] bg-[#2B5797] text-[8px] font-bold text-[#E9F0FA]">&gt;_</span>
        <span className="truncate">PowerShell</span>
      </span>
      <KitAdd16 style={{ width: 14, height: 14 }} className="mb-1.5 ml-1 text-[#9A9A9A]" />
      <KitChevronDown12 className="mb-2 text-[#9A9A9A]" />
    </span>
  );
}

export function FigmaTitle() {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2 pl-2.5 text-[12px] text-[#E6E6E6]">
      <AppIcon app="figma" size={16} onDark />
      <span className="hidden text-[#B3B3B3] @min-[520px]/win:inline">Drafts /</span>
      <span className="truncate">Kaleo landing</span>
      <KitChevronDown12 className="text-[#9A9A9A]" />
    </span>
  );
}

export function PinwallTitle() {
  return (
    <span className="flex min-w-0 items-center gap-2 pl-2.5 text-[12px] text-[#3B3430]">
      <AppIcon app="pinwall" size={16} />
      <span className="truncate">Hero references</span>
    </span>
  );
}

/* ====================================================================== */
/* VS Code                                                                 */
/* ====================================================================== */

const VS = { bg: "#1F1F1F", side: "#181818", bar: "#181818", tab: "#1F1F1F", tabOff: "#181818", line: "#2B2B2B", ink: "#CCCCCC", ink2: "#9D9D9D", ink3: "#6E7681" };

/** A small highlighter for the TypeScript on screen: keywords, strings, numbers, comments, JSX tags. */
const TOKEN = /(\/\/.*$)|("[^"]*"|'[^']*'|`[^`]*`)|\b(import|from|export|function|const|let|return|if|else|type|switch|case|default)\b|\b(\d+(?:\.\d+)?)\b|(<\/?[A-Z][A-Za-z]*|<\/?[a-z]+(?=[\s>]))|\b([A-Z][A-Za-z]+)\b|([a-zA-Z_]+)(?=\()/gm;
const COLOR = ["#6A9955", "#CE9178", "#C586C0", "#B5CEA8", "#569CD6", "#4EC9B0", "#DCDCAA"];

function highlight(line: string) {
  const out: ReactNode[] = [];
  let last = 0;
  line.replace(TOKEN, (m, ...groups) => {
    const at = groups[groups.length - 2] as number;
    if (at > last) out.push(line.slice(last, at));
    const kind = groups.slice(0, 7).findIndex((g) => g !== undefined);
    out.push(
      <span key={at} style={{ color: COLOR[kind] }}>
        {m}
      </span>,
    );
    last = at + m.length;
    return m;
  });
  if (last < line.length) out.push(line.slice(last));
  return out;
}

const CODE = [
  'import { useTick } from "@/lib/state";',
  'import { Ring } from "./widgets";',
  "",
  "// One moment per Scene, shown in the Island.",
  "export function IslandMoment({ scene }: Props) {",
  "  const tick = useTick();",
  "  switch (scene) {",
  '    case "focus":',
  "      return <Pomodoro left={25 * 60 - tick} />;",
  '    case "code": {',
  "      const song = nowPlaying(tick);",
  "      return (",
  "        <Row art={song.art} label={song.title}>",
  "          <Waveform playing={song.playing} />",
  "        </Row>",
  "      );",
  "    }",
  "    default:",
  "      return null;",
  "  }",
  "}",
  "",
  "export const MOMENT_MS = 2800;",
];

const TREE: [string, number, "dir" | "file", string?][] = [
  ["src", 0, "dir"],
  ["components", 1, "dir"],
  ["hero", 2, "dir"],
  ["Dock.tsx", 3, "file"],
  ["Island.tsx", 3, "file", "M"],
  ["widgets.tsx", 3, "file", "M"],
  ["lib", 1, "dir"],
  ["scenes.ts", 2, "file", "M"],
  ["state.tsx", 2, "file"],
  ["moments.ts", 2, "file", "U"],
  ["package.json", 0, "file"],
  ["README.md", 0, "file"],
];

export function VsCodeApp() {
  const [tab, setTab] = useState(0);
  const tabs = ["Island.tsx", "scenes.ts", "moments.ts"];
  return (
    <div className="@container/app flex h-full flex-col text-[12px]" style={{ background: VS.bg, color: VS.ink }}>
      <div className="flex min-h-0 flex-1">
        {/* Activity bar */}
        <div className="flex w-[40px] shrink-0 flex-col items-center gap-3.5 pt-2.5" style={{ background: VS.side, color: VS.ink3 }}>
          <KitFileText16 style={{ width: 20, height: 20, color: VS.ink }} />
          <KitSearch20 style={{ width: 20, height: 20 }} />
          <span className="relative">
            <KitBranch20 style={{ width: 20, height: 20 }} />
            <span className="absolute -bottom-1 -right-1.5 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-[#0078D4] px-0.5 text-[8.5px] font-semibold text-[#F2F7FC]">3</span>
          </span>
          <KitBug20 style={{ width: 20, height: 20 }} />
          <KitPuzzle16 style={{ width: 20, height: 20 }} />
        </div>
        {/* Explorer */}
        <aside className="relative hidden w-[184px] shrink-0 flex-col overflow-hidden border-r @min-[520px]/app:flex" style={{ background: VS.side, borderColor: VS.line }}>
          <div className="flex h-7 items-center px-3 text-[11px] uppercase tracking-[0.04em]" style={{ color: VS.ink2 }}>
            Explorer <KitMoreHorizontal16 className="ml-auto" style={{ width: 14, height: 14 }} />
          </div>
          <div className="flex h-[22px] items-center gap-1 px-1.5 text-[11px] font-semibold uppercase" style={{ color: VS.ink }}>
            <KitChevronDown12 /> kaleo-site
          </div>
          {TREE.map(([n, d, kind, git]) => {
            const on = n === tabs[tab];
            return (
              <div
                key={n}
                className="flex h-[22px] items-center gap-1.5 pr-2"
                style={{ paddingLeft: 10 + d * 10, background: on ? "#37373D" : undefined, outline: on ? "1px solid #0078D4" : undefined, outlineOffset: -1 }}
              >
                {kind === "dir" ? (
                  <KitChevronDown12 style={{ color: VS.ink2 }} />
                ) : (
                  <span className="w-3 shrink-0 text-center text-[9px] font-bold" style={{ color: n.endsWith(".json") ? "#CBCB41" : n.endsWith(".md") ? "#519ABA" : "#3178C6" }}>
                    {n.endsWith(".json") ? "{}" : n.endsWith(".md") ? "M↓" : "TS"}
                  </span>
                )}
                <span className="truncate" style={{ color: git === "M" ? "#E2C08D" : git === "U" ? "#73C991" : VS.ink }}>
                  {n}
                </span>
                {git && (
                  <span className="ml-auto text-[11px] font-semibold" style={{ color: git === "M" ? "#E2C08D" : "#73C991" }}>
                    {git}
                  </span>
                )}
              </div>
            );
          })}
        </aside>
        {/* Editor */}
        <main className="relative flex min-w-0 flex-1 flex-col">
          <div className="flex h-[30px] shrink-0" style={{ background: VS.tabOff }}>
            {tabs.map((t, i) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(i)}
                className="flex h-full items-center gap-1.5 border-r px-3 text-[12px]"
                style={{ borderColor: VS.line, background: i === tab ? VS.tab : undefined, color: i === tab ? "#F2F2F0" : VS.ink2, boxShadow: i === tab ? "inset 0 1px 0 #0078D4" : undefined }}
              >
                <span className="text-[9px] font-bold text-[#3178C6]">TS</span>
                {t}
                {i === 0 && <span className="ml-1 h-2 w-2 rounded-full bg-[#CCCCCC]" />}
              </button>
            ))}
            <span className="ml-auto flex items-center gap-2.5 px-2" style={{ color: VS.ink2 }}>
              <KitPlay16 style={{ width: 14, height: 14 }} />
              <KitSidebarLeft16 style={{ width: 14, height: 14 }} />
              <KitMoreHorizontal16 style={{ width: 14, height: 14 }} />
            </span>
          </div>
          <div className="flex h-[22px] shrink-0 items-center gap-1 px-3 text-[11.5px]" style={{ color: VS.ink2 }}>
            src <KitChevronRight12 /> components <KitChevronRight12 /> hero <KitChevronRight12 /> <span style={{ color: VS.ink }}>Island.tsx</span>
          </div>
          <div className="relative min-h-0 flex-1 overflow-hidden font-mono text-[12px] leading-[18px]">
            {CODE.map((l, i) => (
              <div key={i} className="flex whitespace-pre" style={i === 12 ? { background: "#2A2D2E" } : undefined}>
                <span className="w-10 shrink-0 select-none pr-3 text-right" style={{ color: i === 12 ? "#C6C6C6" : "#6E7681" }}>
                  {i + 31}
                </span>
                <span className="min-w-0" style={{ color: "#9CDCFE" }}>
                  {highlight(l)}
                  {i === 12 && <span className="caret ml-px inline-block h-[14px] w-[2px] translate-y-[2px] bg-[#AEAFAD]" />}
                </span>
              </div>
            ))}
            {/* Minimap */}
            <div className="pointer-events-none absolute right-2 top-1 hidden w-[52px] space-y-[2px] opacity-60 @min-[560px]/app:block" aria-hidden>
              {CODE.concat(CODE).map((l, i) => (
                <div key={i} className="h-[2px] rounded-[1px]" style={{ width: `${Math.min(100, l.length * 2.2)}%`, background: i % 7 === 3 ? "#6A9955" : i % 5 === 1 ? "#C586C0" : "#9CDCFE" }} />
              ))}
              <div className="absolute inset-x-0 top-0 h-[54px] bg-[rgb(121_121_121/0.18)]" />
            </div>
          </div>
        </main>
      </div>
      {/* Status bar */}
      <footer className="flex h-[22px] shrink-0 items-center gap-3 px-2 text-[11px]" style={{ background: "#181818", color: VS.ink2, borderTop: `1px solid ${VS.line}` }}>
        <span className="flex h-full items-center bg-[#0078D4] px-2 text-[#F2F7FC]">
          <KitCode16 style={{ width: 13, height: 13 }} />
        </span>
        <span className="flex items-center gap-1">
          <KitBranch16 style={{ width: 13, height: 13 }} /> feat/island-moments
        </span>
        <KitSync16 style={{ width: 13, height: 13 }} />
        <span className="flex items-center gap-1">
          <KitAlertCircle16 style={{ width: 13, height: 13 }} /> 0 <KitAlertTriangle16 style={{ width: 13, height: 13 }} /> 1
        </span>
        <span className="ml-auto hidden gap-3 @min-[520px]/app:flex">
          <span>Ln 43, Col 39</span>
          <span>Spaces: 2</span>
          <span>UTF-8</span>
          <span>TypeScript JSX</span>
        </span>
        <span className="ml-auto @min-[520px]/app:ml-0">Prettier</span>
      </footer>
    </div>
  );
}

/* ====================================================================== */
/* Windows Terminal                                                        */
/* ====================================================================== */

const TERM: { t: string; c?: string }[][] = [
  [{ t: "PS C:\\dev\\kaleo-site> ", c: "#CCCCCC" }, { t: "git status", c: "#F2F2F2" }],
  [{ t: "On branch feat/island-moments" }],
  [{ t: "Your branch is ahead of 'origin/feat/island-moments' by 2 commits." }],
  [{ t: "" }],
  [{ t: "Changes not staged for commit:" }],
  [{ t: "        modified:   src/components/hero/Island.tsx", c: "#E06C75" }],
  [{ t: "        modified:   src/lib/scenes.ts", c: "#E06C75" }],
  [{ t: "Untracked files:" }],
  [{ t: "        src/lib/moments.ts", c: "#E06C75" }],
  [{ t: "" }],
  [{ t: "PS C:\\dev\\kaleo-site> ", c: "#CCCCCC" }, { t: "npm run dev", c: "#F2F2F2" }],
  [{ t: "" }],
  [{ t: "> kaleo-site@0.4.0 dev" }],
  [{ t: "> next dev --turbopack" }],
  [{ t: "" }],
  [{ t: "   Local:   ", c: "#9A9A9A" }, { t: "http://localhost:3000", c: "#61AFEF" }],
  [{ t: " ✓ Ready in 1.8s", c: "#98C379" }],
  [{ t: " ○ Compiling / ...", c: "#9A9A9A" }],
  [{ t: " ✓ Compiled / in 2.4s (1,204 modules)", c: "#98C379" }],
  [{ t: " GET / 200 in 2611ms", c: "#CCCCCC" }],
  [{ t: " GET /icon.svg 200 in 38ms", c: "#CCCCCC" }],
];

export function TerminalApp() {
  return (
    <div className="relative flex h-full flex-col justify-end overflow-hidden px-3 pb-2.5 pt-2 font-mono text-[11.5px] leading-[17px]" style={{ background: "#0C0C0C", color: "#CCCCCC" }}>
      {TERM.map((line, i) => (
        <div key={i} className="whitespace-pre">
          {line.map((p, k) => (
            <span key={k} style={{ color: p.c }}>
              {p.t || "\u00a0"}
            </span>
          ))}
        </div>
      ))}
      <div className="whitespace-pre">
        PS C:\dev\kaleo-site&gt; <span className="caret inline-block h-[13px] w-[7px] translate-y-[2px] bg-[#CCCCCC]" />
      </div>
      <span className="pointer-events-none absolute bottom-2 right-[3px] top-2 w-[3px]" aria-hidden>
        <span className="absolute bottom-0 h-[30%] w-full rounded-[2px] bg-[rgb(204_204_204/0.28)]" />
      </span>
    </div>
  );
}

/* ====================================================================== */
/* Figma, with the fill colour picker open                                 */
/* ====================================================================== */

const FG = { bar: "#2C2C2C", panel: "#2C2C2C", line: "#444444", canvas: "#1E1E1E", ink: "#E6E6E6", ink2: "#B3B3B3", ink3: "#8C8C8C", blue: "#0D99FF" };

const LAYERS: [string, number, ReactNode, boolean?][] = [
  ["Desktop 1440", 0, <KitFrame16 key="f" />],
  ["Island card", 1, <KitCheckboxBlank16 key="a" />, true],
  ["Headline", 2, <KitText16 key="b" />],
  ["Buttons", 2, <KitFrame16 key="c" />],
  ["Dock", 1, <KitFrame16 key="d" />],
  ["Window / Steam", 1, <KitFrame16 key="e" />],
  ["Wallpaper", 1, <KitCheckboxBlank16 key="g" />],
];

export function FigmaApp() {
  const [hex, setHex] = useState("E8558B");
  const swatches = ["E8558B", "1F7A6B", "F2B45A", "8B7CF6", "2A6FB8", "FF5A36", "C6F24E", "101217"];
  return (
    <div className="@container/app flex h-full flex-col text-[11.5px]" style={{ background: FG.canvas, color: FG.ink }}>
      {/* Toolbar */}
      <div className="flex h-10 shrink-0 items-center gap-1 border-b px-2" style={{ background: FG.bar, borderColor: FG.line }}>
        {[KitCursor16, KitFrame16, KitShapes16, KitEdit16, KitText16, KitComment16].map((I, i) => (
          <span key={i} className="grid h-7 w-7 place-items-center rounded-[5px]" style={i === 0 ? { background: FG.blue, color: "#F4FAFF" } : { color: FG.ink }}>
            <I style={{ width: 15, height: 15 }} />
          </span>
        ))}
        <span className="mx-auto hidden text-[12px] @min-[560px]/app:inline">
          Hero v6 <span style={{ color: FG.ink3 }}>· edited just now</span>
        </span>
        <span className="ml-auto flex items-center gap-2">
          <span className="flex -space-x-1.5">
            {["#F2B45A", "#8B7CF6"].map((c) => (
              <span key={c} className="h-5 w-5 rounded-full border-2 border-[#2C2C2C]" style={{ background: c }} />
            ))}
          </span>
          <KitPlay16 style={{ width: 15, height: 15 }} />
          <span className="rounded-[5px] px-2.5 py-1 text-[11.5px] font-semibold text-[#F4FAFF]" style={{ background: FG.blue }}>
            Share
          </span>
        </span>
      </div>
      <div className="flex min-h-0 flex-1">
        {/* Layers */}
        <aside className="hidden w-[176px] shrink-0 flex-col border-r @min-[600px]/app:flex" style={{ background: FG.panel, borderColor: FG.line }}>
          <div className="flex gap-3 border-b px-3 py-2 font-semibold" style={{ borderColor: FG.line }}>
            <span>Layers</span>
            <span style={{ color: FG.ink3 }}>Assets</span>
          </div>
          <div className="px-3 pb-1 pt-2 text-[11px] font-semibold" style={{ color: FG.ink2 }}>
            Pages
          </div>
          {["Hero", "Widgets", "Archive"].map((p, i) => (
            <div key={p} className="px-3 py-[3px]" style={{ color: i === 0 ? FG.ink : FG.ink2 }}>
              {i === 0 ? "✓ " : "\u2003"}
              {p}
            </div>
          ))}
          <div className="my-1.5 h-px" style={{ background: FG.line }} />
          {LAYERS.map(([n, d, icon, on]) => (
            <div key={n} className="flex h-[24px] items-center gap-1.5 pr-2" style={{ paddingLeft: 10 + d * 12, background: on ? "#0C4A75" : undefined }}>
              <span className="[&>svg]:h-3 [&>svg]:w-3" style={{ color: on ? "#BCE3FF" : FG.ink3 }}>
                {icon}
              </span>
              <span className="truncate">{n}</span>
            </div>
          ))}
        </aside>
        {/* Canvas */}
        <main className="relative min-w-0 flex-1 overflow-hidden" style={{ background: FG.canvas }}>
          <div className="absolute left-[7%] top-[9%] text-[10.5px]" style={{ color: FG.ink3 }}>
            Desktop 1440
          </div>
          <div className="absolute left-[7%] right-[7%] top-[13%] aspect-[16/10] max-h-[78%] overflow-hidden shadow-[0_8px_30px_rgb(0_0_0/0.4)]">
            <Art paint={paintBanner} seed={71} />
            {/* The design on the frame: a card, a dock bar */}
            <div className="absolute left-1/2 top-[8%] h-[38%] w-[52%] -translate-x-1/2 rounded-[6px] bg-[#F7F2EA]/85 p-[3%]">
              <div className="h-[18%] w-[70%] rounded-[2px] bg-[#1B1F1D]/80" />
              <div className="mt-[4%] h-[18%] w-[52%] rounded-[2px] bg-[#1B1F1D]/80" />
              <div className="mt-[6%] h-[7%] w-[80%] rounded-[2px] bg-[#1B1F1D]/30" />
              <div className="mt-[3%] flex gap-[4%]">
                <div className="h-[14px] w-[28%] rounded-[3px]" style={{ background: `#${hex}` }} />
                <div className="h-[14px] w-[24%] rounded-[3px] bg-[#1B1F1D]/15" />
              </div>
            </div>
            <div className="absolute bottom-[5%] left-1/2 h-[9%] w-[58%] -translate-x-1/2 rounded-[6px] bg-[#F7F2EA]/45" />
            {/* Selection */}
            <div className="pointer-events-none absolute left-1/2 top-[8%] h-[38%] w-[52%] -translate-x-1/2 outline outline-1 outline-[#0D99FF]">
              {["-left-[3px] -top-[3px]", "-right-[3px] -top-[3px]", "-left-[3px] -bottom-[3px]", "-right-[3px] -bottom-[3px]"].map((p) => (
                <span key={p} className={`absolute h-[6px] w-[6px] border border-[#0D99FF] bg-[#F4FAFF] ${p}`} />
              ))}
              <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 rounded-[3px] px-1 text-[9.5px] tabular-nums text-[#F4FAFF]" style={{ background: FG.blue }}>
                748 × 342
              </span>
            </div>
          </div>
          {/* Fill colour picker */}
          <div className="absolute right-[3%] top-[6%] w-[188px] rounded-[8px] border p-2 shadow-[0_10px_30px_rgb(0_0_0/0.5)]" style={{ background: "#2C2C2C", borderColor: FG.line }}>
            <div className="flex items-center justify-between pb-1.5 text-[11px]">
              <span className="font-semibold">Fill</span>
              <span style={{ color: FG.ink3 }}>Custom</span>
            </div>
            <div className="relative h-[96px] rounded-[3px]" style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #FAFAF8, hsl(338 100% 50%))` }}>
              <span className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#F4F4F4] shadow-[0_0_0_1px_rgb(0_0_0/0.3)]" style={{ left: "64%", top: "12%" }} />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <KitEyedropper16 style={{ width: 14, height: 14, color: FG.ink2 }} />
              <div className="flex-1 space-y-1.5">
                <div className="relative h-2.5 rounded-[2px]" style={{ background: "linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)" }}>
                  <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#F4F4F4]" style={{ left: "94%" }} />
                </div>
                <div className="relative h-2.5 rounded-[2px]" style={{ background: `linear-gradient(90deg, transparent, #${hex}), repeating-conic-gradient(#555 0 25%, #777 0 50%) 0 0 / 6px 6px` }}>
                  <span className="absolute right-0 top-1/2 h-3 w-3 -translate-y-1/2 translate-x-1/2 rounded-full border-2 border-[#F4F4F4]" />
                </div>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[11px] tabular-nums">
              <span className="flex items-center gap-1 rounded-[3px] px-1.5 py-0.5" style={{ background: "#383838", color: FG.ink2 }}>
                Hex <KitChevronDown12 />
              </span>
              <span className="flex-1 rounded-[3px] px-1.5 py-0.5 font-mono" style={{ background: "#383838" }}>
                {hex}
              </span>
              <span className="rounded-[3px] px-1.5 py-0.5" style={{ background: "#383838" }}>
                100%
              </span>
            </div>
            <div className="mt-2 border-t pt-1.5 text-[10.5px]" style={{ borderColor: FG.line, color: FG.ink3 }}>
              Document colours
            </div>
            <div className="mt-1 flex gap-1">
              {swatches.map((c) => (
                <button key={c} type="button" onClick={() => setHex(c)} aria-label={`#${c}`} className="h-4 w-4 rounded-[3px]" style={{ background: `#${c}`, boxShadow: c === hex ? "0 0 0 1.5px #0D99FF" : "inset 0 0 0 1px rgb(255 255 255 / 0.15)" }} />
              ))}
            </div>
          </div>
        </main>
        {/* Design panel */}
        <aside className="hidden w-[176px] shrink-0 flex-col border-l @min-[700px]/app:flex" style={{ background: FG.panel, borderColor: FG.line }}>
          <div className="flex gap-3 border-b px-3 py-2 font-semibold" style={{ borderColor: FG.line }}>
            <span>Design</span>
            <span style={{ color: FG.ink3 }}>Prototype</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 border-b px-3 py-2 tabular-nums" style={{ borderColor: FG.line }}>
            {[
              ["X", "346"],
              ["Y", "18"],
              ["W", "748"],
              ["H", "342"],
            ].map(([k, v]) => (
              <span key={k} className="flex gap-2 rounded-[3px] px-1.5 py-0.5" style={{ background: "#383838" }}>
                <span style={{ color: FG.ink3 }}>{k}</span>
                {v}
              </span>
            ))}
            <span className="col-span-2 flex gap-2 rounded-[3px] px-1.5 py-0.5" style={{ background: "#383838" }}>
              <span style={{ color: FG.ink3 }}>Radius</span>16
            </span>
          </div>
          {[
            ["Fill", <Fragment key="f"><span className="h-3.5 w-3.5 rounded-[2px]" style={{ background: `#${hex}` }} /><span className="font-mono">{hex}</span><span className="ml-auto">100%</span></Fragment>],
            ["Stroke", <span key="s" style={{ color: FG.ink3 }}>Click + to add</span>],
            ["Effects", <span key="e">Background blur · 24</span>],
            ["Export", <span key="x" style={{ color: FG.ink3 }}>PNG · 2x</span>],
          ].map(([k, v]) => (
            <div key={k as string} className="border-b px-3 py-2" style={{ borderColor: FG.line }}>
              <div className="flex items-center justify-between font-semibold">
                {k}
                <KitAdd16 style={{ width: 13, height: 13, color: FG.ink2 }} />
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">{v}</div>
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
}

/* ====================================================================== */
/* Pinwall: a reference board                                              */
/* ====================================================================== */

const REFS: { cover: Cover; h: number; label: string }[] = [
  { cover: { style: "pines", colors: ["#F4D9B8", "#2F3A2E", "#E7B98A"], seed: 81 }, h: 92, label: "Light study, 6 pm" },
  { cover: { style: "orb", colors: ["#1E1730", "#E8558B", "#FFD6E4"], seed: 82 }, h: 70, label: "Glow" },
  { cover: { style: "swiss", colors: ["#F1ECE2", "#2A6FB8", "#F2B45A"], seed: 83 }, h: 78, label: "Grid, poster" },
  { cover: { style: "dunes", colors: ["#FFE8D6", "#E07A5F", "#F2CC8F"], seed: 84 }, h: 96, label: "Warm dunes" },
  { cover: { style: "tide", colors: ["#E8F4F8", "#7FC8A9", "#F48FB1"], seed: 85 }, h: 64, label: "Stripes" },
  { cover: { style: "bloom", colors: ["#FFF1E4", "#F48FB1", "#8FD3F4"], seed: 86 }, h: 84, label: "Palette, spring" },
];

export function PinwallApp() {
  const palette = ["#E8558B", "#F2B45A", "#7FC8A9", "#8FD3F4", "#2B2330"];
  return (
    <div className="@container/app flex h-full flex-col text-[11.5px]" style={{ background: "#F3EFEA", color: "#3B3430" }}>
      <div className="flex h-8 shrink-0 items-center gap-2.5 border-b border-[#E2DBD3] px-2.5 text-[#6E645D]">
        <KitArrowLeft16 style={{ width: 14, height: 14 }} />
        <KitArrowRight16 style={{ width: 14, height: 14, opacity: 0.4 }} />
        <span className="flex items-center gap-1 rounded-[5px] bg-[#E8E2DA] px-2 py-0.5">
          <KitAdd16 style={{ width: 12, height: 12 }} /> Add
        </span>
        <KitGrid16 style={{ width: 16, height: 16 }} />
        <span className="ml-auto tabular-nums">64%</span>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden p-2.5">
        <div className="columns-2 gap-2.5 @min-[360px]/app:columns-3">
          {REFS.map((r) => (
            <figure key={r.cover.seed} className="mb-2.5 break-inside-avoid">
              <div className="overflow-hidden rounded-[4px] shadow-[0_1px_3px_rgb(0_0_0/0.15)]" style={{ height: r.h }}>
                <Art paint={paintCover(r.cover)} seed={r.cover.seed} />
              </div>
              <figcaption className="mt-1 truncate text-[10.5px] text-[#7D736B]">{r.label}</figcaption>
            </figure>
          ))}
          <div className="mb-2.5 break-inside-avoid rounded-[4px] bg-[#FCE9A8] p-2 text-[11px] leading-[15px] text-[#4A3F1C] shadow-[0_1px_3px_rgb(0_0_0/0.12)]">
            Warm rim light, soft shadows. Keep the glass clear.
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 border-t border-[#E2DBD3] px-2.5 py-1.5">
        <span className="text-[10.5px] text-[#7D736B]">Palette</span>
        {palette.map((c) => (
          <span key={c} className="h-4 w-4 rounded-[3px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]" style={{ background: c }} title={c} />
        ))}
        <span className="ml-auto font-mono text-[10.5px] text-[#7D736B]">#E8558B</span>
      </div>
    </div>
  );
}

/* ====================================================================== */
/* Island moments for the new Scenes                                       */
/* ====================================================================== */

export function useCpu() {
  const tick = useTick();
  const s = series(tick, 0.23, 0.12, 5);
  return Math.round(s[s.length - 1] * 100);
}

/** Create: an export running, 24 assets. */
export function useExport() {
  const tick = useTick();
  const p = ((tick * 3 + 40) % 110) / 100;
  return Math.min(1, p);
}
