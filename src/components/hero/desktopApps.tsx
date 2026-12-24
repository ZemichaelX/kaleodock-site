"use client";

import { KitArrowLeft20 } from "@/components/icons/kitset/KitArrowLeft20";
import { KitArrowUpDown20 } from "@/components/icons/kitset/KitArrowUpDown20";
import { KitClipboard20 } from "@/components/icons/kitset/KitClipboard20";
import { KitFolder24 } from "@/components/icons/kitset/KitFolder24";
import { KitGrid20 } from "@/components/icons/kitset/KitGrid20";
import { KitMoreHorizontal20 } from "@/components/icons/kitset/KitMoreHorizontal20";
import { KitMusicSolid24 } from "@/components/icons/kitset/KitMusicSolid24";
import { KitScissors20 } from "@/components/icons/kitset/KitScissors20";
import { KitShare20 } from "@/components/icons/kitset/KitShare20";
import { KitTextCursor20 } from "@/components/icons/kitset/KitTextCursor20";
import { KitAdd16 } from "@/components/icons/kitset/KitAdd16";
import { KitArrowRight20 } from "@/components/icons/kitset/KitArrowRight20";
import { KitArrowUp20 } from "@/components/icons/kitset/KitArrowUp20";
import { KitChevronRight12 } from "@/components/icons/kitset/KitChevronRight12";
import { KitClose12 } from "@/components/icons/kitset/KitClose12";
import { KitCopy20 } from "@/components/icons/kitset/KitCopy20";
import { KitDownload24 } from "@/components/icons/kitset/KitDownload24";
import { KitFile24 } from "@/components/icons/kitset/KitFile24";
import { KitGlobe16 } from "@/components/icons/kitset/KitGlobe16";
import { KitHome20 } from "@/components/icons/kitset/KitHome20";
import { KitImage24 } from "@/components/icons/kitset/KitImage24";
import { KitMonitor24 } from "@/components/icons/kitset/KitMonitor24";
import { KitRefresh20 } from "@/components/icons/kitset/KitRefresh20";
import { KitSearch16 } from "@/components/icons/kitset/KitSearch16";
import { KitStar16 } from "@/components/icons/kitset/KitStar16";
import { KitTrash20 } from "@/components/icons/kitset/KitTrash20";
import { KitTrash24 } from "@/components/icons/kitset/KitTrash24";
import { KitVideo24 } from "@/components/icons/kitset/KitVideo24";
import { useId, useState, type ComponentType, type ReactNode, type SVGProps } from "react";
import { FanAppIcon } from "@/components/brand/Fan";
import { AppIcon } from "@/components/icons";
import { Painted, paintCover } from "./art";
import { KitMinus16 } from "@/components/icons/kitset/KitMinus16";
import { KitCheckboxBlank16 } from "@/components/icons/kitset/KitCheckboxBlank16";
import { KitClose16 } from "@/components/icons/kitset/KitClose16";

/** Minimise, maximise, close: 46 x 32, red close on hover (Windows 11 title bar). */
function CaptionButtons({ className = "" }: { className?: string }) {
  return (
    <span className={`ml-auto flex h-8 shrink-0 self-start ${className}`} aria-hidden>
      {[KitMinus16, KitCheckboxBlank16, KitClose16].map((I, i) => (
        <span key={i} className={`caption-btn grid h-8 w-[46px] place-items-center ${i === 2 ? "is-close" : ""}`}>
          <I style={{ width: i === 1 ? 12 : 14, height: i === 1 ? 12 : 14 }} />
        </span>
      ))}
    </span>
  );
}


type Glyph = ComponentType<SVGProps<SVGSVGElement> & { primaryFill?: string }>;

/** A glyph painted with a two-stop gradient, like Windows' colour icons. */
export function GradientIcon({ icon: Icon, from, to, size = 20 }: { icon: Glyph; from: string; to: string; size?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      <svg width="0" height="0" className="absolute" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
        </defs>
      </svg>
      <Icon primaryFill={`url(#${id})`} style={{ width: size, height: size }} />
    </span>
  );
}

const FOLDER = { icon: KitFolder24, from: "#FFD97A", to: "#F0A92A" };

/* ---------- Title bar with a tab, as in Explorer and browsers ---------- */

export function TabBar({ icon, title, onPointerDown, draggable }: { icon: ReactNode; title: string; onPointerDown?: (e: React.PointerEvent) => void; draggable?: boolean }) {
  return (
    <header
      className={`flex h-10 shrink-0 items-end gap-1 bg-[var(--w-title)] pl-2 ${draggable ? "cursor-grab active:cursor-grabbing" : ""}`}
      onPointerDown={onPointerDown}
      style={{ touchAction: "none" }}
    >
      <span className="flex h-8 min-w-0 max-w-[220px] items-center gap-2 rounded-t-[8px] bg-[var(--w-bg)] px-3 text-[12px] text-[var(--w-ink)]">
        {icon}
        <span className="truncate">{title}</span>
        <KitClose12 className="ml-2 shrink-0 text-[var(--w-ink-2)]" />
      </span>
      <span className="mb-1.5 grid h-6 w-6 place-items-center rounded-[8px] text-[var(--w-ink-2)]">
        <KitAdd16 />
      </span>
      <CaptionButtons />
    </header>
  );
}

/* ---------- File Explorer ---------- */

const NAV: { label: string; icon: ReactNode; active?: boolean; gap?: boolean }[] = [
  { label: "Home", icon: <KitHome20 /> },
  { label: "Gallery", icon: <GradientIcon icon={KitImage24} from="#7CC5F2" to="#2E84D6" size={18} /> },
  { label: "Desktop", icon: <GradientIcon icon={KitMonitor24} from="#8FC4EE" to="#3577C4" size={18} />, gap: true },
  { label: "Downloads", icon: <GradientIcon icon={KitDownload24} from="#6DD3A8" to="#21946B" size={18} /> },
  { label: "Documents", icon: <GradientIcon {...FOLDER} size={18} />, active: true },
  { label: "Pictures", icon: <GradientIcon icon={KitImage24} from="#7CC5F2" to="#2E84D6" size={18} /> },
  { label: "Music", icon: <GradientIcon icon={KitMusicSolid24} from="#F7A68A" to="#D9573A" size={18} /> },
  { label: "Videos", icon: <GradientIcon icon={KitVideo24} from="#C89BE8" to="#8A5BC9" size={18} /> },
];

const FILES: { name: string; date: string; type: string; size: string; icon: ReactNode }[] = [
  { name: "Projects", date: "28/11/2026 18:04", type: "File folder", size: "", icon: <GradientIcon {...FOLDER} size={18} /> },
  { name: "Thesis", date: "30/11/2026 09:12", type: "File folder", size: "", icon: <GradientIcon {...FOLDER} size={18} /> },
  { name: "Receipts", date: "14/11/2026 12:40", type: "File folder", size: "", icon: <GradientIcon {...FOLDER} size={18} /> },
  { name: "Chapter 3 draft.docx", date: "30/11/2026 08:51", type: "Word document", size: "84 KB", icon: <GradientIcon icon={KitFile24} from="#7FB2F0" to="#2B65C4" size={18} /> },
  { name: "Budget 2026.xlsx", date: "27/11/2026 21:16", type: "Excel worksheet", size: "31 KB", icon: <GradientIcon icon={KitFile24} from="#6FCF97" to="#1E8A4E" size={18} /> },
  { name: "Trip photos.zip", date: "22/11/2026 16:02", type: "Compressed folder", size: "412 MB", icon: <GradientIcon icon={KitFile24} from="#F7D27A" to="#D99A1F" size={18} /> },
  { name: "Notes.txt", date: "29/11/2026 23:30", type: "Text document", size: "2 KB", icon: <GradientIcon icon={KitFile24} from="#D7DBE0" to="#9AA3AD" size={18} /> },
];

export function ExplorerApp() {
  const [sel, setSel] = useState(1);
  const tool = "grid h-8 w-8 place-items-center rounded-[8px] text-[var(--w-ink-2)] hover:bg-[var(--w-chip)]";
  return (
    <div className="flex h-full flex-col text-[12px]">
      {/* address row */}
      <div className="flex h-11 shrink-0 items-center gap-1 border-b border-[var(--w-line)] px-2">
        <span className={tool}>
          <KitArrowLeft20 />
        </span>
        <span className={`${tool} opacity-40`}>
          <KitArrowRight20 />
        </span>
        <span className={tool}>
          <KitArrowUp20 />
        </span>
        <span className={tool}>
          <KitRefresh20 />
        </span>
        <span className="ml-1 flex h-8 min-w-0 flex-1 items-center gap-1.5 rounded-[8px] bg-[var(--w-chip)] px-2.5 text-[var(--w-ink)]">
          <GradientIcon {...FOLDER} size={16} />
          <span className="truncate text-[var(--w-ink-2)]">This PC</span>
          <KitChevronRight12 className="shrink-0 text-[var(--w-ink-3)]" />
          <span className="truncate">Documents</span>
        </span>
        <span className="ml-1 hidden h-8 w-[30%] max-w-[220px] items-center gap-1.5 rounded-[8px] bg-[var(--w-chip)] px-2.5 text-[var(--w-ink-3)] md:flex">
          <KitSearch16 /> Search Documents
        </span>
      </div>
      {/* command bar */}
      <div className="flex h-11 shrink-0 items-center gap-0.5 border-b border-[var(--w-line)] px-2 text-[var(--w-ink-2)]">
        <span className="flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[var(--w-ink)] hover:bg-[var(--w-chip)]">
          <KitAdd16 /> New
        </span>
        <span className="mx-1 h-5 w-px bg-[var(--w-line)]" />
        {[KitScissors20, KitCopy20, KitClipboard20, KitTextCursor20, KitShare20, KitTrash20].map((I, i) => (
          <span key={i} className={tool}>
            <I />
          </span>
        ))}
        <span className="mx-1 h-5 w-px bg-[var(--w-line)]" />
        <span className="hidden h-8 items-center gap-1.5 rounded-[8px] px-2.5 hover:bg-[var(--w-chip)] lg:flex">
          <KitArrowUpDown20 /> Sort
        </span>
        <span className="hidden h-8 items-center gap-1.5 rounded-[8px] px-2.5 hover:bg-[var(--w-chip)] lg:flex">
          <KitGrid20 /> View
        </span>
        <span className={tool}>
          <KitMoreHorizontal20 />
        </span>
      </div>
      <div className="flex min-h-0 flex-1">
        <nav className="hidden w-[168px] shrink-0 flex-col gap-0.5 border-r border-[var(--w-line)] p-2 md:flex" aria-hidden>
          {NAV.map((n) => (
            <span key={n.label} className={n.gap ? "mt-2 border-t border-[var(--w-line)] pt-2" : ""}>
              <span className={`flex h-8 items-center gap-2.5 rounded-[8px] px-2.5 ${n.active ? "bg-[var(--w-chip)] font-semibold text-[var(--w-ink)]" : "text-[var(--w-ink-2)]"}`}>
                {n.icon}
                {n.label}
              </span>
            </span>
          ))}
        </nav>
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="grid grid-cols-[minmax(0,2.4fr)_minmax(0,1.5fr)_minmax(0,1.2fr)_56px] gap-3 border-b border-[var(--w-line)] px-4 py-2 text-[var(--w-ink-3)]">
            <span>Name</span>
            <span className="truncate">Date modified</span>
            <span className="truncate">Type</span>
            <span className="text-right">Size</span>
          </div>
          <ul className="px-2 py-1">
            {FILES.map((f, i) => (
              <li key={f.name}>
                <button
                  type="button"
                  onClick={() => setSel(i)}
                  className={`grid w-full grid-cols-[minmax(0,2.4fr)_minmax(0,1.5fr)_minmax(0,1.2fr)_56px] items-center gap-3 rounded-[8px] px-2 py-1.5 text-left ${
                    sel === i ? "bg-[color-mix(in_srgb,var(--accent)_14%,transparent)]" : "hover:bg-[var(--w-chip)]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2 text-[var(--w-ink)]">
                    {f.icon}
                    <span className="truncate">{f.name}</span>
                  </span>
                  <span className="truncate tabular-nums text-[var(--w-ink-2)]">{f.date}</span>
                  <span className="truncate text-[var(--w-ink-2)]">{f.type}</span>
                  <span className="text-right tabular-nums text-[var(--w-ink-2)]">{f.size}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex h-7 shrink-0 items-center gap-4 border-t border-[var(--w-line)] px-4 text-[11px] text-[var(--w-ink-3)]">
        <span>7 items</span>
        <span>1 item selected</span>
      </div>
    </div>
  );
}

/* ---------- Browser ---------- */

export function BrowserApp() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-10 shrink-0 items-center gap-1 border-b border-[var(--w-line)] px-2 text-[var(--w-ink-2)]">
        <KitArrowLeft20 className="shrink-0" />
        <KitArrowRight20 className="shrink-0 opacity-40" />
        <KitRefresh20 className="shrink-0" />
        <span className="ml-1 flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded-[8px] bg-[var(--w-chip)] px-2.5 text-[12px]">
          <KitGlobe16 className="shrink-0" />
          <span className="truncate text-[var(--w-ink)]">fieldnotes.blog/the-quiet-desk</span>
        </span>
        <KitStar16 className="shrink-0" />
      </div>
      {/* Bookmarks bar */}
      <div className="flex h-7 shrink-0 items-center gap-3 border-b border-[var(--w-line)] px-3 text-[11px] text-[var(--w-ink-2)]">
        {["Inbox", "Calendar", "Thesis drive", "Library proxy"].map((b, k) => (
          <span key={b} className="flex items-center gap-1.5 truncate">
            <span className="h-3 w-3 shrink-0 rounded-[2px]" style={{ background: ["#D9534F", "#3B82C4", "#E0A030", "#6A8F5B"][k] }} />
            {b}
          </span>
        ))}
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <header className="flex items-center justify-between border-b border-[var(--w-line)] px-5 py-2 text-[11.5px] text-[var(--w-ink-2)]">
          <span className="font-semibold text-[var(--w-ink)]">Field Notes</span>
          <span className="flex gap-3">
            <span>Essays</span>
            <span>Tools</span>
            <span>About</span>
          </span>
        </header>
        <article className="px-5 pt-3">
          <p className="text-[11px] text-[var(--w-ink-3)]">Essay · 6 min read · 27 Nov 2026</p>
          <h3 className="mt-1 text-[17px] font-semibold leading-[22px] tracking-[-0.01em] text-[var(--w-ink)]">The quiet desk</h3>
          <div className="mt-2.5 h-[64px] overflow-hidden rounded-[4px]">
            <Painted paint={paintCover({ style: "dunes", colors: ["#C9D6E2", "#6F8CA8", "#F1D9BC"], seed: 52 })} seed={52} />
          </div>
          <div className="mt-2.5 space-y-2 text-[12px] leading-[18px] text-[var(--w-ink-2)]">
            <p>A tidy screen won&rsquo;t write the chapter for you, but it does stop the little things asking for attention every ninety seconds.</p>
            <p>I keep three windows open when I write: the draft, the sources, and one browser tab I&rsquo;m allowed to look at. Everything else waits for the break.</p>
          </div>
        </article>
        <span className="pointer-events-none absolute bottom-1 right-[3px] top-1 w-[3px]" aria-hidden>
          <span className="absolute top-[4%] h-[28%] w-full rounded-[2px] bg-[rgb(30_34_32/0.3)]" />
        </span>
      </div>
    </div>
  );
}

export function BrowserTabIcon() {
  return <AppIcon app="chrome" size={14} />;
}

/* ---------- Desktop icons, top left ---------- */

const ICONS: { label: string; icon: ReactNode }[] = [
  { label: "This PC", icon: <GradientIcon icon={KitMonitor24} from="#9CCBF2" to="#2F72C4" size={36} /> },
  { label: "Recycle Bin", icon: <GradientIcon icon={KitTrash24} from="#E7ECF1" to="#A9B4BF" size={36} /> },
  { label: "Documents", icon: <GradientIcon {...FOLDER} size={36} /> },
  {
    label: "Kaleo Dock",
    icon: <FanAppIcon size={36} />,
  },
];

/** Before and after (round 10): the stock icons plus a plain folder, the same on both sides. */
const PLAIN: { label: string; icon: ReactNode }[] = [...ICONS.slice(0, 3), { label: "Projects", icon: <GradientIcon {...FOLDER} size={36} /> }];

/**
 * Round 25: the labels take the tone of the wallpaper they sit on (data-tone, ink from tone.css):
 * Windows' own white labels with their shadow on a dark wallpaper (the stock blue), dark ink on a
 * light one (Kaleo Dock's Chill desk), where white labels fell to 1.5:1.
 */
export function DesktopIcons({ className = "", plain = false, tone = "dark", compact = false }: { className?: string; plain?: boolean; tone?: "light" | "dark"; compact?: boolean }) {
  // KD-014: compact is the phone's Before and after (Figma 146:5973): 64px wide, 60px apart, so the
  // column clears the Island beside it and the Clock below it in Kaleo Dock's half.
  return (
    <ul className={`desktop-icons flex flex-col ${compact ? "" : "gap-1"} ${className}`} aria-label="Desktop icons" data-tone={tone}>
      {(plain ? PLAIN : ICONS).map((i) => (
        <li key={i.label}>
          <span className={`desktop-icon flex flex-col items-center rounded-[8px] text-center ${compact ? "w-16 gap-0.5 px-0.5 py-1" : "w-[76px] gap-1 px-1 py-1.5"}`}>
            {i.icon}
            <span className={`desktop-icon-label text-[11.5px] font-medium leading-[14px] ${compact ? "whitespace-nowrap" : ""}`}>{i.label}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
