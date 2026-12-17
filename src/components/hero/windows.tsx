"use client";

import { KitFolder24 } from "@/components/icons/kitset/KitFolder24";
import { KitSignal20 } from "@/components/icons/kitset/KitSignal20";
import { KitEye16 } from "@/components/icons/kitset/KitEye16";
import { KitHeadphones16 } from "@/components/icons/kitset/KitHeadphones16";
import { KitMicrophone16 } from "@/components/icons/kitset/KitMicrophone16";
import { KitMicrophoneOff16 } from "@/components/icons/kitset/KitMicrophoneOff16";
import { KitSettings16 } from "@/components/icons/kitset/KitSettings16";
import { KitVolumeHigh16 } from "@/components/icons/kitset/KitVolumeHigh16";
import { motion, useDragControls } from "framer-motion";
import { type ReactNode, type RefObject } from "react";
import { AppIcon } from "@/components/icons";
import { engine } from "@/lib/glass/engine";
import { stream } from "@/lib/live";
import type { WindowSpec } from "@/lib/scenes";
import { useTick, useSceneFlags } from "@/lib/state";
import { BrowserApp, BrowserTabIcon, ExplorerApp, GradientIcon, TabBar } from "./desktopApps";
import { Painted, paintCover } from "./art";
import { FigmaApp, FigmaTitle, PinwallApp, PinwallTitle, TerminalApp, TerminalTitle, VsCodeApp, VsCodeTitle } from "./apps2";
import { AVATAR_COVERS, CaptionButtons, FolioApp, FolioTitle, NotionApp, NotionTitle, ObsApp, ObsTitle, SpotifyApp, SpotifyTitle, SteamApp, SteamTitle } from "./apps";

type Theme = "light" | "dark" | "sepia";

/** Title bar content and colour where the app draws its own (menus, tabs, search). */
const TITLE: Partial<Record<WindowSpec["id"], ReactNode>> = {
  notes: <NotionTitle />,
  library: <SteamTitle />,
  studio: <ObsTitle />,
  player: <SpotifyTitle />,
  reader: <FolioTitle />,
  editor: <VsCodeTitle />,
  shell: <TerminalTitle />,
  design: <FigmaTitle />,
  board: <PinwallTitle />,
};
const TITLE_BG: Partial<Record<WindowSpec["id"], string>> = {
  notes: "#FBFBFA",
  library: "#171A21",
  studio: "#202022",
  player: "#000000",
  reader: "linear-gradient(90deg, #1E1712, #17120E)",
  editor: "#1F1F1F",
  shell: "#1F1F1F",
  design: "#2C2C2C",
  board: "#ECE6DF",
};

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
  editor: "dark",
  shell: "dark",
  design: "dark",
  board: "light",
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
  const { reduced } = useSceneFlags();
  const theme = THEME[spec.id];
  return (
    <motion.section
      aria-label={`${spec.title} window`}
      className={`app-window theme-${theme} @container/win absolute flex flex-col overflow-hidden`}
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
          icon={spec.id === "explorer" ? <GradientIcon icon={KitFolder24} from="#FFD97A" to="#F0A92A" size={16} /> : <BrowserTabIcon />}
        />
      ) : (
        <header
          className={`flex h-8 shrink-0 items-center ${draggable ? "cursor-grab active:cursor-grabbing" : ""}`}
          onPointerDown={(e) => draggable && controls.start(e)}
          style={{ touchAction: "none", background: TITLE_BG[spec.id] }}
        >
          {TITLE[spec.id] ?? (
            <span className="flex items-center gap-2 pl-2.5">
              <AppIcon app={spec.app} size={16} onDark={theme !== "light"} />
              <span className="text-[12px] text-[var(--w-ink-2)]">{spec.title}</span>
            </span>
          )}
          <CaptionButtons />
        </header>
      )}
      <div className="relative min-h-0 flex-1">{children}</div>
    </motion.section>
  );
}

/* Game: Discord, a voice channel with the squad in it */
const VOICE = [
  { n: "mika.wav", talking: true, i: 0 },
  { n: "Ojo", talking: false, i: 1 },
  { n: "lenka", talking: false, i: 2, muted: true },
];
const SERVERS = ["#5865F2", "#3BA55D", "#E67E22", "#9B59B6"];

export function PartyApp() {
  const tick = useTick();
  const ms = 22 + ((tick * 7) % 5);
  return (
    <div className="flex h-full text-[12px]" style={{ background: "#2B2D31", color: "#DBDEE1" }}>
      {/* Server rail */}
      <div className="flex w-[44px] shrink-0 flex-col items-center gap-1.5 pt-2" style={{ background: "#1E1F22" }}>
        {SERVERS.map((c, k) => (
          <span key={c} className="relative grid h-8 w-8 place-items-center text-[11px] font-semibold text-[#F2F3F5]" style={{ background: c, borderRadius: k === 1 ? 10 : 16 }}>
            {["S", "Sq", "H", "N"][k]}
            {k === 1 && <span className="absolute -left-[8px] h-5 w-1 rounded-r-[2px] bg-[#F2F3F5]" />}
          </span>
        ))}
      </div>
      {/* Channels */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="flex h-9 shrink-0 items-center border-b border-[#1F2023] px-3 text-[12.5px] font-semibold text-[#F2F3F5]">Saltline Squad</div>
        <div className="min-h-0 flex-1 overflow-hidden px-2 pt-2">
          <div className="px-1 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.02em] text-[#949BA4]">Text channels</div>
          {["general", "clips", "lfg"].map((c) => (
            <div key={c} className="flex h-6 items-center gap-1.5 rounded-[4px] px-2 text-[#949BA4]">
              <span className="text-[14px] leading-none">#</span> {c}
            </div>
          ))}
          <div className="px-1 pb-1 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.02em] text-[#949BA4]">Voice channels</div>
          <div className="flex h-6 items-center gap-1.5 rounded-[4px] bg-[#404249] px-2 text-[#F2F3F5]">
            <KitVolumeHigh16 style={{ width: 13, height: 13 }} /> Saltline run
          </div>
          {VOICE.map((v) => (
            <div key={v.n} className="flex h-6 items-center gap-2 pl-7 pr-2">
              <span className="h-5 w-5 shrink-0 overflow-hidden rounded-full" style={{ boxShadow: v.talking ? "0 0 0 2px #23A55A" : undefined }}>
                <Painted paint={paintCover(AVATAR_COVERS[v.i])} seed={AVATAR_COVERS[v.i].seed} />
              </span>
              <span className="truncate" style={{ color: v.talking ? "#F2F3F5" : "#B5BAC1" }}>
                {v.n}
              </span>
              {v.muted && <KitMicrophoneOff16 style={{ width: 13, height: 13 }} className="ml-auto text-[#949BA4]" />}
            </div>
          ))}
        </div>
        {/* Voice connected and the user panel */}
        <div className="shrink-0 border-t border-[#1F2023] px-2.5 py-1.5" style={{ background: "#232428" }}>
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#23A55A]">
            <KitSignal20 style={{ width: 13, height: 13 }} /> Voice Connected
            <span className="ml-auto text-[10.5px] font-normal tabular-nums text-[#949BA4]">{ms} ms</span>
          </div>
          <div className="truncate text-[11px] text-[#949BA4]">Saltline run / Saltline Squad</div>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="h-6 w-6 shrink-0 overflow-hidden rounded-full">
              <Painted paint={paintCover(AVATAR_COVERS[0])} seed={AVATAR_COVERS[0].seed} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[11.5px] font-semibold text-[#F2F3F5]">mika.wav</span>
              <span className="block truncate text-[10.5px] text-[#949BA4]">In Saltline</span>
            </span>
            <span className="ml-auto flex gap-1.5 text-[#B5BAC1]">
              <KitMicrophone16 style={{ width: 14, height: 14 }} />
              <KitHeadphones16 style={{ width: 14, height: 14 }} />
              <KitSettings16 style={{ width: 14, height: 14 }} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Stream: Twitch chat, popped out */
const CHAT = [
  { u: "pixelfern", c: "#9ACD32", m: "that jump was clean", b: ["sub"] },
  { u: "doru_k", c: "#1E90FF", m: "what dock is that?", b: [] },
  { u: "maya_exe", c: "#FF7F50", m: "the island up top is so good", b: ["sub"] },
  { u: "ben_on_bass", c: "#8A2BE2", m: "gg, followed", b: [] },
  { u: "StreamElements", c: "#5CB85C", m: "Saltline runs every Friday at 20:00", b: ["mod"] },
  { u: "tamsin", c: "#DAA520", m: "hi from Leeds", b: [] },
  { u: "oskar_k", c: "#2E8B57", m: "lap 2 already?", b: ["sub"] },
  { u: "noor", c: "#FF69B4", m: "that sunset level is unreal", b: [] },
  { u: "doru_k", c: "#1E90FF", m: "clip that", b: [] },
  { u: "lenka", c: "#00BFFF", m: "first time catching you live", b: ["sub"] },
  { u: "ben_on_bass", c: "#8A2BE2", m: "sound mix is great today", b: [] },
  { u: "maya_exe", c: "#FF7F50", m: "hydrate check", b: ["sub"] },
];

function Badge({ kind }: { kind: string }) {
  return kind === "mod" ? (
    <span className="mr-1 inline-grid h-[14px] w-[14px] translate-y-[2px] place-items-center rounded-[2px] bg-[#00AD03] text-[9px] font-bold text-[#F4F4F2]">⚔</span>
  ) : (
    <span className="mr-1 inline-block h-[14px] w-[14px] translate-y-[2px] rounded-[2px] bg-[linear-gradient(135deg,#C6F24E,#2FD1A8)]" />
  );
}

export function ChatApp() {
  const tick = useTick();
  const s = stream(tick);
  const step = Math.floor(tick / 3);
  // Enough lines to fill any window height; older ones are clipped at the top.
  const shown = Array.from({ length: 14 }, (_, i) => CHAT[(step + i) % CHAT.length]);
  return (
    <div className="flex h-full flex-col text-[12px]" style={{ background: "#18181B", color: "#EFEFF1" }}>
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-[#2F2F35] px-3 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#ADADB8]">
        <span>Stream chat</span>
        <span className="flex items-center gap-1 font-normal normal-case tabular-nums tracking-normal">
          <KitEye16 style={{ width: 12, height: 12, color: "#EB0400" }} /> {s.viewers.toLocaleString("en-US")}
        </span>
      </div>
      <div className="mx-2 mt-2 shrink-0 rounded-[4px] border border-[#2F2F35] bg-[#1F1F23] px-2.5 py-1.5 text-[11.5px] leading-[16px]">
        <span className="block text-[10.5px] font-semibold text-[#ADADB8]">Pinned by StreamElements</span>
        New Saltline runs every Friday at 20:00. Be nice in chat.
      </div>
      <ul className="flex min-h-0 flex-1 flex-col justify-end gap-[3px] overflow-hidden px-3 py-2 leading-[18px]">
        {shown.map((x, i) => (
          <motion.li key={`${step + i}`} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {x.b.map((b) => (
              <Badge key={b} kind={b} />
            ))}
            <span className="font-bold" style={{ color: x.c }}>
              {x.u}
            </span>
            <span className="text-[#EFEFF1]">: {x.m}</span>
          </motion.li>
        ))}
      </ul>
      <div className="shrink-0 px-2 pb-2">
        <div className="rounded-[4px] border border-[#3A3A3D] bg-[#18181B] px-2.5 py-1.5 text-[11.5px] text-[#ADADB8]">Send a message</div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#ADADB8]">
          <span className="tabular-nums">◆ 2,140</span>
          <span className="rounded-[4px] bg-[#9147FF] px-2.5 py-1 text-[11.5px] font-semibold text-[#F4F4F2]">Chat</span>
        </div>
      </div>
    </div>
  );
}

export function WindowContent({ id }: { id: WindowSpec["id"] }) {
  switch (id) {
    case "notes":
      return <NotionApp />;
    case "library":
      return <SteamApp />;
    case "party":
      return <PartyApp />;
    case "studio":
      return <ObsApp />;
    case "chat":
      return <ChatApp />;
    case "player":
      return <SpotifyApp />;
    case "reader":
      return <FolioApp />;
    case "explorer":
      return <ExplorerApp />;
    case "editor":
      return <VsCodeApp />;
    case "shell":
      return <TerminalApp />;
    case "design":
      return <FigmaApp />;
    case "board":
      return <PinwallApp />;
    case "browser":
      return <BrowserApp />;
  }
}
