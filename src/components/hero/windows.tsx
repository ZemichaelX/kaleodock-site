"use client";

import {
  Checkmark12Filled,
  Dismiss16Regular,
  Mic16Filled,
  Next20Filled,
  Pause24Filled,
  Play24Filled,
  Previous20Filled,
  Square16Regular,
  Subtract16Regular,
  ArrowShuffle20Regular,
  ArrowRepeatAll20Regular,
  Speaker216Filled,
  Eye16Filled,
} from "@fluentui/react-icons";
import { motion, useDragControls } from "framer-motion";
import { useState, type ReactNode, type RefObject } from "react";
import { AppIcon } from "@/components/icons";
import { engine } from "@/lib/glass/engine";
import { fmt, fmtHms, stream } from "@/lib/live";
import { music } from "@/lib/widgetState";
import type { WindowSpec } from "@/lib/scenes";
import { useScene, useTick } from "@/lib/state";
import { AlbumArt, Waveform, useMusic } from "./widgets";
import { BrowserApp, BrowserTabIcon, ExplorerApp, GradientIcon, TabBar } from "./desktopApps";
import { Folder24Filled } from "@fluentui/react-icons";

type Theme = "light" | "dark" | "sepia";

const THEME: Record<WindowSpec["id"], Theme> = {
  notes: "light",
  library: "dark",
  party: "dark",
  studio: "dark",
  chat: "dark",
  player: "dark",
  reader: "sepia",
  explorer: "light",
  browser: "light",
};

export function AppWindow({
  spec,
  z,
  onFocus,
  constraints,
  draggable,
  children,
}: {
  spec: WindowSpec;
  z: number;
  onFocus: () => void;
  constraints: RefObject<HTMLDivElement | null>;
  draggable: boolean;
  children: ReactNode;
}) {
  const controls = useDragControls();
  const { reduced } = useScene();
  const theme = THEME[spec.id];
  return (
    <motion.section
      aria-label={`${spec.title} window`}
      className={`app-window theme-${theme} absolute flex flex-col overflow-hidden`}
      style={{
        [spec.side]: spec.x,
        top: spec.y,
        width: spec.w,
        height: spec.h,
        zIndex: z,
      }}
      drag={draggable}
      dragControls={controls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0.04}
      dragConstraints={constraints}
      onPointerDown={onFocus}
      onDrag={() => engine.kick(120)}
      initial={{ opacity: 0, y: reduced ? 0 : 18, scale: reduced ? 1 : 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: reduced ? 0.15 : 0.45, delay: reduced ? 0 : 0.14, ease: [0.2, 0.8, 0.2, 1] } }}
      exit={{ opacity: 0, y: reduced ? 0 : 10, scale: reduced ? 1 : 0.98, transition: { duration: 0.22 } }}
    >
      {spec.id === "explorer" || spec.id === "browser" ? (
        <TabBar
          draggable={draggable}
          onPointerDown={(e) => draggable && controls.start(e)}
          title={spec.id === "explorer" ? "Documents" : "The quiet desk"}
          icon={spec.id === "explorer" ? <GradientIcon icon={Folder24Filled} from="#FFD97A" to="#F0A92A" size={16} /> : <BrowserTabIcon />}
        />
      ) : (
      <header
        className={`flex h-9 shrink-0 items-center gap-2 pl-3 ${draggable ? "cursor-grab active:cursor-grabbing" : ""}`}
        onPointerDown={(e) => draggable && controls.start(e)}
        style={{ touchAction: "none" }}
      >
        <AppIcon app={spec.app} size={18} onDark={theme !== "light"} />
        <span className="text-[12px] font-medium text-[var(--w-ink-2)]">{spec.title}</span>
        <span className="ml-auto flex h-full" aria-hidden>
          {[Subtract16Regular, Square16Regular, Dismiss16Regular].map((I, i) => (
            <span key={i} className={`caption-btn grid h-full w-[42px] place-items-center ${i === 2 ? "is-close" : ""}`}>
              <I style={{ width: 14, height: 14 }} />
            </span>
          ))}
        </span>
      </header>
      )}
      <div className="relative min-h-0 flex-1">{children}</div>
    </motion.section>
  );
}

/* Focus: notes app */
export function NotesApp() {
  const [done, setDone] = useState([true, true, false, false]);
  const items = ["Outline the argument for 3.2", "Pull quotes from the interviews", "Draft section 3.2, about 1,200 words", "Send to Dr. Okafor by Friday"];
  const count = done.filter(Boolean).length;
  return (
    <div className="flex h-full">
      <aside className="hidden w-[150px] shrink-0 flex-col gap-0.5 border-r border-[var(--w-line)] p-2.5 text-[12px] text-[var(--w-ink-2)] xl:flex">
        <span className="px-2 pb-1.5 pt-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--w-ink-3)]">Thesis</span>
        {["Chapter 1", "Chapter 2", "Chapter 3", "Sources", "Reading list"].map((n, i) => (
          <span key={n} className={`rounded-[8px] px-2 py-1.5 ${i === 2 ? "bg-[var(--w-chip)] font-semibold text-[var(--w-ink)]" : ""}`}>
            {n}
          </span>
        ))}
      </aside>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="h-[22%] min-h-[56px] bg-[radial-gradient(80%_120%_at_20%_0%,#F4C39A_0%,transparent_60%),radial-gradient(70%_120%_at_90%_100%,#78AF9F_0%,transparent_65%),linear-gradient(120deg,#E9DFC9,#BFD6CB)]" />
        <div className="px-6 pb-5">
          <div className="-mt-5 grid h-10 w-10 place-items-center rounded-[12px] bg-[var(--w-bg)] text-[22px] shadow-sm">
            <span className="font-display text-[18px] font-semibold text-[#1F7A6B]">3</span>
          </div>
          <h3 className="mt-2 font-display text-[22px] font-medium leading-tight tracking-[-0.015em] text-[var(--w-ink)]">Chapter 3: Methods</h3>
          <p className="mt-1 text-[11.5px] text-[var(--w-ink-3)]">Edited 4 min ago</p>
          <div className="mt-4 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-[2px] bg-[var(--w-chip)]">
              <motion.div className="h-full rounded-[2px] bg-[#1F7A6B]" animate={{ width: `${(count / 4) * 100}%` }} />
            </div>
            <span className="text-[11.5px] font-medium tabular-nums text-[var(--w-ink-2)]">{count} of 4</span>
          </div>
          <ul className="mt-3 space-y-1">
            {items.map((t, i) => (
              <li key={t}>
                <button
                  type="button"
                  onClick={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))}
                  className="flex w-full items-center gap-2.5 rounded-[8px] px-1 py-1.5 text-left text-[13px] hover:bg-[var(--w-chip)]"
                >
                  <span
                    className={`grid h-4 w-4 shrink-0 place-items-center rounded-[8px] border ${
                      done[i] ? "border-[#1F7A6B] bg-[#1F7A6B] text-[#F4F1EA]" : "border-[var(--w-ink-3)]"
                    }`}
                  >
                    {done[i] && <Checkmark12Filled style={{ width: 11, height: 11 }} />}
                  </span>
                  <span className={done[i] ? "text-[var(--w-ink-3)] line-through" : "text-[var(--w-ink)]"}>{t}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* Game: library */
const GAMES = [
  { name: "Saltline", hours: "42 h", art: ["#FF6A3D", "#3A0E14", "#FFB36B"] },
  { name: "Ninefold", hours: "18 h", art: ["#5A7FA8", "#141C28", "#BFD5EA"] },
  { name: "Low Orbit Courier", hours: "7 h", art: ["#D9C26A", "#2A2414", "#F4E7B0"] },
  { name: "Ashgrove", hours: "63 h", art: ["#6FAF7B", "#13221A", "#D2EBC9"] },
  { name: "Quiet Engine", hours: "2 h", art: ["#C27BA0", "#24121C", "#F0C9DB"] },
];

function Art({ art, className = "" }: { art: string[]; className?: string }) {
  const [a, b, c] = art;
  return (
    <span
      className={`block ${className}`}
      style={{ background: `radial-gradient(60% 80% at 75% 20%, ${c} 0%, transparent 55%), radial-gradient(90% 90% at 10% 100%, ${a} 0%, transparent 65%), linear-gradient(150deg, ${a}, ${b})` }}
    />
  );
}

export function LibraryApp() {
  const [sel, setSel] = useState(0);
  const g = GAMES[sel];
  return (
    <div className="flex h-full">
      <aside className="w-[38%] max-w-[210px] shrink-0 border-r border-[var(--w-line)] p-2 text-[12.5px]">
        <span className="block px-2 pb-1.5 pt-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--w-ink-3)]">Installed</span>
        {GAMES.map((x, i) => (
          <button
            type="button"
            key={x.name}
            onClick={() => setSel(i)}
            className={`flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left ${i === sel ? "bg-[var(--w-chip)] text-[var(--w-ink)]" : "text-[var(--w-ink-2)] hover:bg-[var(--w-chip)]"}`}
          >
            <Art art={x.art} className="h-5 w-5 shrink-0 rounded-[8px]" />
            <span className="truncate">{x.name}</span>
          </button>
        ))}
      </aside>
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <Art art={g.art} className="absolute inset-0 opacity-90" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,rgba(10,8,9,0.92))]" />
        <div className="absolute inset-x-0 bottom-0 p-5">
          <h3 className="font-display text-[clamp(24px,2.2vw,34px)] font-medium leading-none tracking-[-0.02em] text-[#F6EFE9]">{g.name}</h3>
          <p className="mt-2 text-[12px] text-[#F6EFE9]/70">Last played yesterday · {g.hours} total</p>
          <div className="mt-4 flex items-center gap-2">
            <span className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--accent-ink)]">
              <Play24Filled style={{ width: 16, height: 16 }} /> Play
            </span>
            <span className="inline-flex h-9 items-center rounded-[8px] bg-[#F6EFE9]/10 px-3 text-[12.5px] text-[#F6EFE9]/85">Party of 3 online</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const FRIENDS = [
  { n: "mika.wav", s: "In Saltline", c: "#3FD574", talking: true },
  { n: "Ojo", s: "In Saltline", c: "#3FD574", talking: false },
  { n: "lenka", s: "Online", c: "#3FD574", talking: false },
  { n: "Sam R.", s: "Away, back at 9", c: "#F2B45A", talking: false },
];

export function PartyApp() {
  return (
    <div className="flex h-full flex-col p-3">
      <div className="flex items-center justify-between px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--w-ink-3)]">
        <span>Voice, Saltline squad</span>
        <span className="tabular-nums">3 / 5</span>
      </div>
      <ul className="mt-2 space-y-0.5">
        {FRIENDS.map((f) => (
          <li key={f.n} className="flex items-center gap-2.5 rounded-[8px] px-1.5 py-1.5">
            <span className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-[8px] bg-[var(--w-chip)] text-[12px] font-semibold text-[var(--w-ink)] ${f.talking ? "ring-2 ring-[#3FD574]" : ""}`}>
              {f.n[0].toUpperCase()}
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--w-bg)]" style={{ background: f.c }} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-medium text-[var(--w-ink)]">{f.n}</span>
              <span className="block truncate text-[11.5px] text-[var(--w-ink-3)]">{f.s}</span>
            </span>
            {f.talking && <Mic16Filled className="ml-auto text-[#3FD574]" />}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-center gap-2 rounded-[8px] bg-[var(--w-chip)] px-2.5 py-2 text-[12px] text-[var(--w-ink-2)]">
        <span className="h-2 w-2 rounded-full bg-[#3FD574]" /> Voice connected, 24 ms
      </div>
    </div>
  );
}

/* Stream: studio */
/** A frame of the made-up game "Saltline": sea cliffs at dusk with a light HUD. */
function GameFrame() {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="gf-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0F3B3A" />
          <stop offset="0.55" stopColor="#2E8C7A" />
          <stop offset="1" stopColor="#E7C26A" />
        </linearGradient>
        <linearGradient id="gf-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1F6E68" />
          <stop offset="1" stopColor="#0A2523" />
        </linearGradient>
        <radialGradient id="gf-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF1C2" />
          <stop offset="1" stopColor="#FFD27A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="180" fill="url(#gf-sky)" />
      <circle cx="214" cy="104" r="44" fill="url(#gf-sun)" />
      <circle cx="214" cy="104" r="11" fill="#FFE7A8" />
      <rect y="108" width="320" height="72" fill="url(#gf-sea)" />
      <path d="M0 108h320" stroke="#F4D48A" strokeOpacity="0.6" />
      <path d="M150 118h128M176 128h80M196 138h44" stroke="#FFE7A8" strokeOpacity="0.35" strokeWidth="1.2" />
      <path d="M0 64 L34 58 L58 76 L80 70 L104 96 L118 108 L0 108Z" fill="#0B2A27" />
      <path d="M0 84 L22 80 L46 92 L70 104 L84 108 L0 108Z" fill="#071C1A" />
      <path d="M320 82 L296 78 L276 96 L262 108 L320 108Z" fill="#0B2A27" />
      <path d="M128 122 l18 -6 l22 6 l-20 4z" fill="#C6F24E" />
      <path d="M146 116 v-14 l10 12z" fill="#EAF2EC" />
      <g fill="#EAF2EC" fontFamily="ui-sans-serif, system-ui" fontSize="7" fontWeight="600">
        <rect x="10" y="158" width="58" height="5" rx="2" fill="#081110" fillOpacity="0.6" />
        <rect x="10" y="158" width="41" height="5" rx="2" fill="#C6F24E" />
        <text x="10" y="153">HULL 72</text>
        <circle cx="296" cy="154" r="15" fill="#081110" fillOpacity="0.55" stroke="#EAF2EC" strokeOpacity="0.4" />
        <circle cx="299" cy="150" r="2" fill="#C6F24E" />
        <path d="M296 154 l4 -8" stroke="#EAF2EC" strokeOpacity="0.7" />
        <text x="160" y="16" textAnchor="middle">LAP 2 / 3</text>
      </g>
    </svg>
  );
}

/** An illustrated webcam feed: a lit room and a person in headphones. */
function Webcam() {
  return (
    <svg className="h-full w-full" viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="wc-room" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2B3B44" />
          <stop offset="1" stopColor="#15201F" />
        </linearGradient>
        <radialGradient id="wc-key" cx="0.3" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#2FD1A8" stopOpacity="0.35" />
          <stop offset="1" stopColor="#2FD1A8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="wc-skin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#D9A27C" />
          <stop offset="1" stopColor="#9C6A4E" />
        </linearGradient>
      </defs>
      <rect width="120" height="90" fill="url(#wc-room)" />
      <rect x="78" y="10" width="30" height="20" rx="3" fill="#C6F24E" fillOpacity="0.18" />
      <rect x="84" y="36" width="22" height="3" rx="1" fill="#FF8A6B" fillOpacity="0.5" />
      <rect width="120" height="90" fill="url(#wc-key)" />
      <path d="M30 90 C32 70 44 63 60 63 C76 63 88 70 90 90Z" fill="#1E2A30" />
      <path d="M50 64 h20 v6 a10 10 0 0 1 -20 0z" fill="url(#wc-skin)" />
      <ellipse cx="60" cy="46" rx="13" ry="15" fill="url(#wc-skin)" />
      <path d="M46 42 C46 28 74 28 74 42 C74 36 68 31 60 31 C52 31 46 36 46 42Z" fill="#2A1C16" />
      <path d="M44 48 C44 26 76 26 76 48" fill="none" stroke="#0E1416" strokeWidth="3" />
      <rect x="41" y="44" width="6" height="11" rx="3" fill="#0E1416" />
      <rect x="73" y="44" width="6" height="11" rx="3" fill="#0E1416" />
      <path d="M74 54 q-4 8 -12 9" fill="none" stroke="#0E1416" strokeWidth="1.5" />
      <rect x="4" y="4" width="22" height="9" rx="2" fill="#081110" fillOpacity="0.7" />
      <circle cx="9" cy="8.5" r="1.8" fill="#E5484D" />
      <text x="13" y="11" fontSize="6" fontWeight="700" fill="#EAF2EC" fontFamily="ui-sans-serif, system-ui">CAM</text>
    </svg>
  );
}

export function StudioApp() {
  const tick = useTick();
  const s = stream(tick);
  const [scene, setScene] = useState(1);
  const scenes = ["Starting soon", "Main cam", "Gameplay", "Be right back"];
  return (
    <div className="flex h-full flex-col">
      <div className="relative m-2.5 mb-0 min-h-0 flex-1 overflow-hidden rounded-[8px]">
        <GameFrame />
        <span className="absolute bottom-3 left-3 rounded-[8px] bg-[#081110]/70 px-2 py-1 text-[11px] font-medium text-[#EAF2EC]">{scenes[scene]}</span>
        <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-[8px] bg-[#E5484D] px-2 py-1 text-[11px] font-bold tracking-[0.05em] text-[#FFF5F3]">
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#FFF5F3]" /> LIVE {fmtHms(s.live)}
        </span>
        <span className="absolute right-3 top-3 flex items-center gap-1 rounded-[8px] bg-[#081110]/70 px-2 py-1 text-[11px] tabular-nums text-[#EAF2EC]">
          <Eye16Filled style={{ width: 12, height: 12 }} /> {s.viewers.toLocaleString("en-US")}
        </span>
        <span className="absolute bottom-3 right-3 h-[38%] w-[28%] overflow-hidden rounded-[8px] border border-[#EAF2EC]/25 shadow-[0_6px_18px_rgb(0_0_0/0.4)]">
          <Webcam />
        </span>
      </div>
      <div className="grid shrink-0 grid-cols-[1.1fr_1fr] gap-2.5 p-2.5 text-[12px]">
        <div className="rounded-[8px] bg-[var(--w-chip)] p-1.5">
          <span className="block px-1.5 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--w-ink-3)]">Scenes</span>
          {scenes.map((n, i) => (
            <button
              type="button"
              key={n}
              onClick={() => setScene(i)}
              className={`block w-full rounded-[8px] px-1.5 py-1 text-left ${i === scene ? "bg-[var(--accent)] font-semibold text-[var(--accent-ink)]" : "text-[var(--w-ink-2)]"}`}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="space-y-2.5 rounded-[8px] bg-[var(--w-chip)] p-2.5">
          <span className="block text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--w-ink-3)]">Audio</span>
          {[
            ["Mic", 0.72],
            ["Desktop", 0.48],
          ].map(([n, v]) => (
            <div key={n as string}>
              <div className="flex items-center justify-between text-[11px] text-[var(--w-ink-2)]">
                <span className="flex items-center gap-1">
                  {n === "Mic" ? <Mic16Filled style={{ width: 12, height: 12 }} /> : <Speaker216Filled style={{ width: 12, height: 12 }} />}
                  {n}
                </span>
              </div>
              <div className="meter mt-1 h-1.5 overflow-hidden rounded-[2px] bg-[var(--w-line)]">
                <span className="meter-fill block h-full rounded-[2px]" style={{ width: `${(v as number) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const CHAT = [
  { u: "pixelfern", c: "#C6F24E", m: "that jump was clean" },
  { u: "doru_k", c: "#2FD1A8", m: "what dock is that?" },
  { u: "maya.exe", c: "#FF8A6B", m: "the little island up top is so good" },
  { u: "ben_on_bass", c: "#8FB7E6", m: "gg, followed" },
  { u: "pixelfern", c: "#C6F24E", m: "run it back" },
  { u: "tamsin", c: "#F2B45A", m: "hi from Leeds" },
  { u: "oskar", c: "#B9A7F0", m: "lap 2 already?" },
  { u: "noor", c: "#7FD6C2", m: "that sunset level is unreal" },
  { u: "doru_k", c: "#2FD1A8", m: "clip that" },
  { u: "lenka", c: "#F2A0B8", m: "first time catching you live" },
  { u: "ben_on_bass", c: "#8FB7E6", m: "the sound mix is great today" },
  { u: "maya.exe", c: "#FF8A6B", m: "hydrate check" },
];

export function ChatApp() {
  const tick = useTick();
  const s = stream(tick);
  const step = Math.floor(tick / 3);
  // Enough lines to fill any window height; older ones are clipped at the top.
  const shown = Array.from({ length: 12 }, (_, i) => CHAT[(step + i) % CHAT.length]);
  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-between border-b border-[var(--w-line)] px-3 py-2 text-[11.5px]">
        <span className="font-semibold uppercase tracking-[0.08em] text-[var(--w-ink-3)]">Stream chat</span>
        <span className="flex items-center gap-1 tabular-nums text-[var(--w-ink-2)]">
          <Eye16Filled style={{ width: 12, height: 12 }} /> {s.viewers.toLocaleString("en-US")}
        </span>
      </div>
      <div className="mx-2.5 mt-2.5 shrink-0 rounded-[8px] bg-[var(--w-chip)] px-2.5 py-2 text-[12px] leading-[16px]">
        <span className="block text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--w-ink-3)]">Pinned</span>
        <span className="text-[var(--w-ink)]">New Saltline runs every Friday at 20:00. Be nice in chat.</span>
      </div>
      <ul className="flex min-h-0 flex-1 flex-col justify-end gap-2 overflow-hidden px-3 py-2 text-[12.5px] leading-[17px]">
        {shown.map((x, i) => (
          <motion.li key={`${step + i}`} layout="position" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
            <span className="font-semibold" style={{ color: x.c }}>
              {x.u}
            </span>{" "}
            <span className="text-[var(--w-ink)]">{x.m}</span>
          </motion.li>
        ))}
      </ul>
      <div className="m-2.5 mt-0 rounded-[8px] border border-[var(--w-line)] px-3 py-2 text-[12px] text-[var(--w-ink-3)]">Send a message</div>
    </div>
  );
}

/* Chill: music player, sharing state with the dock and the Widgets section */
export function PlayerApp() {
  const m = useMusic();
  const t = m.track;
  return (
    <div className="flex h-full flex-col p-4">
      <div className="flex min-h-0 flex-1 gap-4">
        <div className="aspect-square h-full max-h-[200px] shrink-0 overflow-hidden rounded-[12px] shadow-[0_12px_30px_rgba(40,12,10,0.45)]">
          <AlbumArt track={m.index} size="100%" radius={0} />
        </div>
        <div className="flex min-w-0 flex-col justify-end pb-1">
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--w-ink-3)]">Playing from Slow Sundays</span>
          <h3 className="mt-1.5 truncate font-display text-[clamp(22px,2vw,30px)] font-medium leading-tight tracking-[-0.02em] text-[var(--w-ink)]">{t.title}</h3>
          <p className="text-[13px] text-[var(--w-ink-2)]">{t.artist}</p>
          <Waveform bars={22} height={20} playing={m.playing} className="mt-3" />
        </div>
      </div>
      <div className="mt-4">
        <div className="h-1 overflow-hidden rounded-[2px] bg-[var(--w-line)]">
          <div className="h-full rounded-[2px] bg-[var(--accent)] transition-[width] duration-1000 ease-linear" style={{ width: `${m.progress * 100}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] tabular-nums text-[var(--w-ink-3)]">
          <span>{fmt(m.pos)}</span>
          <span>{fmt(t.length)}</span>
        </div>
        <div className="mt-1 flex items-center justify-center gap-5 text-[var(--w-ink-2)]">
          <ArrowShuffle20Regular />
          <button type="button" aria-label="Previous track" onClick={() => music.skip(-1)}>
            <Previous20Filled />
          </button>
          <button
            type="button"
            aria-label={m.playing ? "Pause" : "Play"}
            onClick={music.toggle}
            className="grid h-10 w-10 place-items-center rounded-[12px] bg-[var(--w-ink)] text-[var(--w-bg)]"
          >
            {m.playing ? <Pause24Filled style={{ width: 18, height: 18 }} /> : <Play24Filled style={{ width: 18, height: 18 }} />}
          </button>
          <button type="button" aria-label="Next track" onClick={() => music.skip(1)}>
            <Next20Filled />
          </button>
          <ArrowRepeatAll20Regular />
        </div>
      </div>
    </div>
  );
}

/* Night: reader */
export function ReaderApp() {
  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-hidden px-[9%] pt-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--w-ink-3)]">Chapter 7</p>
        <h3 className="mt-1 font-display text-[22px] font-medium tracking-[-0.01em] text-[var(--w-ink)]">The Harbour Ledger</h3>
        <div className="reader-text mt-3 space-y-3 font-serif text-[15px] leading-[1.65] text-[var(--w-ink-2)]">
          <p>
            By the time the ferry horn sounded twice, Ines had stopped pretending to count the crates. The ledger lay open on the sill, its columns gone soft in the lamplight, and the harbour below
            kept its own slow arithmetic.
          </p>
          <p>She wrote one line before she left: everything arrived, nothing was late, the sea was kind tonight.</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3 border-t border-[var(--w-line)] px-5 py-2.5 text-[11px] text-[var(--w-ink-3)]">
        <span className="tabular-nums">64%</span>
        <div className="h-1 flex-1 overflow-hidden rounded-[2px] bg-[var(--w-line)]">
          <div className="h-full w-[64%] rounded-[2px] bg-[var(--accent)]" />
        </div>
        <span>12 min left in chapter</span>
      </div>
    </div>
  );
}

export function WindowContent({ id }: { id: WindowSpec["id"] }) {
  switch (id) {
    case "notes":
      return <NotesApp />;
    case "library":
      return <LibraryApp />;
    case "party":
      return <PartyApp />;
    case "studio":
      return <StudioApp />;
    case "chat":
      return <ChatApp />;
    case "player":
      return <PlayerApp />;
    case "reader":
      return <ReaderApp />;
    case "explorer":
      return <ExplorerApp />;
    case "browser":
      return <BrowserApp />;
  }
}
