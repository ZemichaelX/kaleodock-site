"use client";

import { Named } from "@/components/ui/Named";
import { KitCalendar16 } from "@/components/icons/kitset/KitCalendar16";
import { KitCamera20 } from "@/components/icons/kitset/KitCamera20";
import { KitCheck16 } from "@/components/icons/kitset/KitCheck16";
import { KitChevronLeft16 } from "@/components/icons/kitset/KitChevronLeft16";
import { KitChevronRight16 } from "@/components/icons/kitset/KitChevronRight16";
import { KitChevronUp20 } from "@/components/icons/kitset/KitChevronUp20";
import { KitClose16 } from "@/components/icons/kitset/KitClose16";
import { KitShieldCheck16 } from "@/components/icons/kitset/KitShieldCheck16";
import { SysGlyph } from "@/components/SysGlyph";
import { useRef, useState, useSyncExternalStore } from "react";
import { AppIcon } from "@/components/icons";
import { dispatchCC, useCCState } from "@/components/sections/control/store";
import { SAMPLE_START, clockParts, timesIn, useHour12, useMinuteLive } from "@/lib/state";
import type { Edge } from "@/lib/dockSetup";
import { Flyout, toggleFlyout } from "./Flyout";
import { HIDDEN_ICONS, LANGUAGES, PRIVACY } from "./sample";
import { notes, notesStore, useFlyoutOpen, useStore } from "./store";

/**
 * Round 16: the taskbar parts that live in the dock's tray (Figma "Dock -
 * taskbar parts", 461:27193), Light and Dark from the ink of the wallpaper
 * behind them: the tray overflow and its hidden icons, the privacy dots and
 * their flyout, the keyboard language and its flyout, the notification bell and
 * its list, the calendar flyout (from the Clock tile) and Show desktop. Sample
 * data only; nothing touches the visitor's PC.
 */

/** Widths along the dock (for the collapse rules in Dock.tsx). */
/** Round 25d: the privacy pill is two 30px marks (a dot and a 20px glyph), 8 apart, 12 in (Figma 462:27378); Show desktop is 12 (464:27682). */
export const PART_W = { overflow: 40, bell: 40, language: 48, privacy: 92, showDesktop: 12 } as const;

/* ---------- Tray overflow: hidden icons (462:27203, 462:27334) ---------- */

export function TrayOverflow({ edge, reduced }: { edge: Edge; reduced: boolean }) {
  const btn = useRef<HTMLButtonElement>(null);
  const open = useFlyoutOpen("hidden");
  const up = edge === "top" ? !open : open;
  return (
    <span className="relative flex shrink-0">
      <button
        ref={btn}
        type="button"
        data-part="overflow"
        aria-label={`Show hidden icons, ${HIDDEN_ICONS.length}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(e) => toggleFlyout("hidden", e)}
        className={`td-tile is-bare is-accent grid h-10 w-10 shrink-0 place-items-center rounded-[20px] ${open ? "is-on" : ""}`}
      >
        <KitChevronUp20 aria-hidden className="td-chev" style={{ width: 20, height: 20, transform: up ? "rotate(180deg)" : undefined }} />
      </button>
      <Flyout id="hidden" anchor={btn} edge={edge} align="center" label="Hidden icons" reduced={reduced} width={216} className="rounded-[20px] p-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="t-title text-[var(--ink)]">Hidden icons</span>
            <span className="text-[12px] font-medium leading-4 text-[var(--ink-2)]">{HIDDEN_ICONS.length}</span>
          </div>
          <div className="td-grid grid grid-cols-4 gap-2" data-grid="4">
            {HIDDEN_ICONS.map((h, i) => (
              <button key={h.id} type="button" title={h.name} aria-label={h.name} data-fly-first={i === 0 ? "" : undefined} className="td-well grid h-10 w-10 place-items-center rounded-[8px]">
                {h.app ? <AppIcon app={h.app} size={20} /> : <Logo src={h.logo!} mono={h.mono} />}
              </button>
            ))}
          </div>
          <p className="t-caption text-[var(--ink-2)]">Drag an icon onto the dock to pin it</p>
        </div>
      </Flyout>
    </span>
  );
}

function Logo({ src, mono, size = 20 }: { src: string; mono?: boolean; size?: number }) {
  if (mono) return <span className="block bg-[var(--ink)]" style={{ width: size, height: size, mask: `url("${src}") center / contain no-repeat`, WebkitMask: `url("${src}") center / contain no-repeat` }} aria-hidden />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={size} height={size} className="block" style={{ width: size, height: size }} aria-hidden />;
}

/* ---------- Privacy dots (462:27378) and their flyout (462:27415) ---------- */

export function TrayPrivacy({ edge, reduced }: { edge: Edge; reduced: boolean }) {
  const btn = useRef<HTMLButtonElement>(null);
  const open = useFlyoutOpen("privacy");
  return (
    <span className="relative flex shrink-0">
      <button
        ref={btn}
        type="button"
        data-part="privacy"
        aria-label="Camera and microphone in use by Google Meet, location by Weather"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(e) => toggleFlyout("privacy", e)}
        className={`td-tile is-bare flex h-10 shrink-0 items-center gap-2 rounded-[20px] px-3 ${open ? "is-on" : ""}`}
      >
        <span className="flex h-5 w-[30px] items-center justify-between" aria-hidden>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: PRIVACY[0].color }} />
          <KitCamera20 style={{ width: 20, height: 20 }} />
        </span>
        <span className="flex h-5 w-[30px] items-center justify-between" aria-hidden>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: PRIVACY[1].color }} />
          <SysGlyph set="tray20" name="mic-on" />
        </span>
      </button>
      <Flyout id="privacy" anchor={btn} edge={edge} align="center" label="In use now" reduced={reduced} width={256} className="rounded-[16px] p-4">
        <div className="flex flex-col gap-2">
          <span className="t-title text-[var(--ink)]">In use now</span>
          {/* Each row opens privacy settings (a click anywhere in the flyout, Figma 467:30519). */}
          {PRIVACY.map((p, i) => (
            <button key={p.id} type="button" data-fly-first={i === 0 ? "" : undefined} className="td-row -mx-1.5 flex items-center gap-2 rounded-[8px] px-1.5 py-0.5 text-left text-[12px] font-medium leading-4">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: p.color }} aria-hidden />
              <span className="text-[var(--ink)]">{p.label}</span>
              <span className="flex-1" />
              <span className="text-[var(--ink-2)]">{p.app}</span>
            </button>
          ))}
          <span className="t-caption text-[var(--ink-2)]">Click to open privacy settings</span>
        </div>
      </Flyout>
    </span>
  );
}

/* ---------- Keyboard language (462:27428) and its flyout (462:27482) ---------- */

export function TrayLanguage({ edge, reduced }: { edge: Edge; reduced: boolean }) {
  const btn = useRef<HTMLButtonElement>(null);
  const open = useFlyoutOpen("language");
  const [lang, setLang] = useState<(typeof LANGUAGES)[number]["id"]>("en");
  const cur = LANGUAGES.find((l) => l.id === lang)!;
  return (
    <span className="relative flex shrink-0">
      <button
        ref={btn}
        type="button"
        data-part="language"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => toggleFlyout("language", e)}
        // Round 32 (owner): a tray glyph, so no backing at rest (hover and open show one, as on the
        // others). Round 25c gave it Glass Clear because "US" in the secondary ink read 4.1:1 on
        // Code's purple through the dock glass alone: both lines now take the primary ink.
        className={`td-tile is-bare is-accent flex h-10 w-12 shrink-0 flex-col items-center justify-center rounded-[20px] ${open ? "is-on" : ""}`}
      >
        <Named name={`Keyboard: ${cur.name}, ${cur.layout}`}>
          <span className="td-lang t-label text-[var(--ink)]">{cur.tile[0]}</span>
          <span className="td-lang t-caption tracking-[0.01em] text-[var(--ink)]">{cur.tile[1]}</span>
        </Named>
      </button>
      <Flyout id="language" anchor={btn} edge={edge} align="center" role="menu" label="Keyboard" reduced={reduced} width={296} className="rounded-[20px] p-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between pb-1 pl-1">
            <span className="t-title text-[var(--ink)]">Keyboard</span>
            <span className="t-caption text-[var(--ink-2)]">Win + Space</span>
          </div>
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              type="button"
              role="menuitemradio"
              aria-checked={l.id === lang}
              data-fly-first={l.id === lang ? "" : undefined}
              onClick={() => setLang(l.id)}
              className={`td-row flex items-center gap-3 rounded-[8px] p-2 text-left ${l.id === lang ? "is-on" : ""}`}
            >
              <span className="td-well grid h-8 w-8 shrink-0 place-items-center rounded-[8px] text-[12px] font-semibold text-[var(--ink)]">{l.code}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="t-title text-[var(--ink)]">{l.name}</span>
                <span className="t-caption text-[var(--ink-2)]">{l.layout}</span>
              </span>
              {l.id === lang && <KitCheck16 aria-hidden style={{ width: 16, height: 16 }} />}
            </button>
          ))}
          <button type="button" role="menuitem" className="td-link self-start px-1 pt-2 text-left">
            Language settings
          </button>
        </div>
      </Flyout>
    </span>
  );
}

/* ---------- Notifications: the bell (463:27308) and its list (463:27651) ---------- */

/**
 * `count`: the unread number in its badge. Off everywhere since round 2G (KD Tester, the office
 * worker): the app's bell counts only Kaleo's own notices, and a red 3 on the home page's dock
 * read as unread numbers from Teams and Outlook, which come later (Roadmap). Unread shows as the
 * dot in the bell's notch, as the small docks drawn in the sections always had it.
 */
export function TrayBell({ edge, reduced, count = false }: { edge: Edge; reduced: boolean; count?: boolean }) {
  const btn = useRef<HTMLButtonElement>(null);
  const open = useFlyoutOpen("notes");
  const n = useStore(notesStore);
  const cc = useCCState();
  const dnd = cc.dnd;
  return (
    <span className="relative flex shrink-0">
      <button
        ref={btn}
        type="button"
        data-part="bell"
        aria-label={`Notifications${n.unread ? `, ${n.unread} new` : ""}${dnd ? ", Do not disturb is on" : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(e) => {
          toggleFlyout("notes", e);
          notes.seen();
        }}
        className={`td-tile td-bell is-bare relative grid h-10 w-10 shrink-0 place-items-center rounded-[20px] ${open ? "is-on" : ""}`}
      >
        {/* Round 25d: with the count showing, the bell is cut away under it (3.5px clear round
            the badge), so the badge never sits on the glyph's strokes (Figma 463:27308). */}
        {/* Round 32: Kaleo's Tray weight bell; under the dot badge, the bell with its notch (badge-slot). */}
        <SysGlyph set="tray20" name={dnd ? "bell-off" : n.unread > 0 && !count ? "bell-badge-slot" : "bell-default"} className={!dnd && n.unread > 0 && count ? "td-bell-cut" : undefined} />
        {n.unread > 0 && !dnd && count && (
          <span className="td-badge absolute left-[26px] top-0 grid h-4 min-w-4 place-items-center rounded-[8px] px-1" aria-hidden key={n.unread}>
            {n.unread > 99 ? "99+" : n.unread}
          </span>
        )}
        {/* The dot sits in the bell's notch: radius 3, centred at (15.5, 4.5) of the 20px glyph. */}
        {n.unread > 0 && !dnd && !count && <span className="td-badge absolute left-[22.5px] top-[11.5px] h-1.5 w-1.5 rounded-full" aria-hidden />}
      </button>
      <Flyout id="notes" anchor={btn} edge={edge} align="dock-end" label="Notifications" reduced={reduced} width={380} className="rounded-[24px] p-4">
        <NotificationList />
      </Flyout>
    </span>
  );
}

function NoteMark({ mark }: { mark: (typeof notesStore.initial)["groups"][number]["mark"] }) {
  if ("logo" in mark) return <Logo src={mark.logo} mono={mark.mono} />;
  return mark.glyph === "calendar" ? <KitCalendar16 aria-hidden style={{ width: 16, height: 16 }} /> : <KitShieldCheck16 aria-hidden style={{ width: 16, height: 16 }} />;
}

/**
 * Round 43 (Design): review states, harmless and client-only. `?notes=off` shows the bell with
 * Windows' notification access off; `?dnd=fallback` the note for a PC without Windows' Do not disturb.
 */
function subscribeUrl(cb: () => void) {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
}
function useReviewParam(name: string, value: string) {
  return useSyncExternalStore(
    subscribeUrl,
    () => {
      try {
        return new URLSearchParams(window.location.search).get(name) === value;
      } catch {
        return false;
      }
    },
    () => false,
  );
}

function NotificationList() {
  const n = useStore(notesStore);
  const cc = useCCState();
  const accessOff = useReviewParam("notes", "off");
  const dndFallback = useReviewParam("dnd", "fallback");
  // KD-467: in the hero and Try it, times follow the visitor's 12 or 24 hours.
  const h12 = useHour12();
  return (
    <div className="flex max-h-[min(560px,calc(100svh-200px))] flex-col gap-3 overflow-y-auto overscroll-contain">
      <div className="flex items-center gap-2">
        <span className="t-title text-[var(--ink)]">Notifications</span>
        <span className="flex-1" />
        <span id="td-dnd" className="text-[12px] font-medium leading-4 text-[var(--ink-2)]">
          Do not disturb
        </span>
        <button type="button" role="switch" aria-checked={cc.dnd} aria-labelledby="td-dnd" data-fly-first onClick={() => dispatchCC({ type: "toggle", key: "dnd" })} className={`td-switch ${cc.dnd ? "is-on" : ""}`}>
          <span className="td-switch-knob" aria-hidden />
        </button>
      </div>
      {cc.dnd && (
        <div className="td-well flex items-center gap-2 rounded-[12px] p-3 text-[12px] font-medium leading-4 text-[var(--ink-2)]">
          <SysGlyph set="reg16" name="bell-off" className="shrink-0" />
          {dndFallback ? "Windows Do not disturb isn’t available. Kaleo stays quiet." : `Quiet until ${timesIn("08:00", h12)}. New ones wait here without a toast.`}
        </div>
      )}
      {accessOff ? (
        <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
          <SysGlyph set="reg16" name="bell-default" />
          <span className="text-[12px] font-medium leading-4 text-[var(--ink-2)]">Windows notifications show here once access is on.</span>
          <button type="button" className="td-well td-btn rounded-[10px] px-3 py-2 text-[12px] font-medium leading-4 text-[var(--ink)]">
            Open notification settings
          </button>
        </div>
      ) : n.groups.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
          <SysGlyph set="reg16" name="bell-default" />
          <span className="t-title text-[var(--ink)]">All caught up</span>
          <span className="text-[12px] font-medium leading-4 text-[var(--ink-2)]">New notifications land here.</span>
        </div>
      ) : (
        n.groups.map((g) => (
          <section key={g.id} className="td-well flex flex-col rounded-[16px] py-1" aria-label={g.app}>
            <div className="flex items-center gap-2 px-3 pb-1 pt-2">
              <NoteMark mark={g.mark} />
              <span className="text-[12px] font-semibold leading-4 text-[var(--ink)]">{g.app}</span>
              {g.items.length > 1 && <span className="t-caption text-[var(--ink-2)]">{g.items.length}</span>}
              <span className="flex-1" />
              <button type="button" aria-label={`Clear ${g.app}`} onClick={() => notes.clearGroup(g.id)} className="td-x grid h-6 w-6 place-items-center rounded-full">
                <KitClose16 aria-hidden style={{ width: 16, height: 16 }} />
              </button>
            </div>
            {g.items.map((it) => (
              <div key={it.id} className="flex items-start gap-2 px-3 py-2">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="t-title truncate text-[var(--ink)]">{it.title}</span>
                  <span className="truncate text-[12px] font-medium leading-4 text-[var(--ink-2)]">{timesIn(it.body, h12)}</span>
                </span>
                <span className="t-caption shrink-0 text-[var(--ink-2)]">{it.when}</span>
              </div>
            ))}
          </section>
        ))
      )}
      <div className="flex items-center gap-2">
        {!accessOff && (
          <button type="button" className="td-link text-left">
            Notification settings
          </button>
        )}
        <span className="flex-1" />
        {!accessOff && n.groups.length > 0 && (
          <button type="button" onClick={notes.clearAll} className="td-well td-btn rounded-[10px] px-3 py-2 text-[12px] font-medium leading-4 text-[var(--ink)]">
            Clear all
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- Calendar flyout (464:28077), from the Clock tile ---------- */

const DOW = ["M", "T", "W", "T", "F", "S", "S"];

/** The time and the date on top, then the month and today (the Clock tile opens it in its own flyout, SystemTiles.tsx). */
/** The ISO week of a date (Monday first; week 1 holds the year's first Thursday). */
function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
}

export function CalendarBody() {
  const now = useMinuteLive();
  const h12 = useHour12();
  const p = clockParts(now, h12);
  const [month, setMonth] = useState(0);
  // KD-467: the month of this clock's today (the visitor's own in the hero), Monday first; five rows,
  // or six when the month needs them.
  const ref = now ?? SAMPLE_START;
  const base = new Date(ref.getFullYear(), ref.getMonth() + month, 1);
  const lead = (base.getDay() + 6) % 7;
  const inDays = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const start = new Date(base);
  start.setDate(1 - lead);
  const days = Array.from({ length: Math.ceil((lead + inDays) / 7) * 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
  const title = base.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  return (
    <div className="flex flex-col">
      {/* The header (Figma Clock flyout 882:43448): the time, a hairline, the day over the date. */}
      <div className="td-fly-clock">
        <span className="td-fly-time">{p.time}</span>
        <span className="td-fly-rule" aria-hidden />
        <span className="td-fly-date">
          <span className="t-caps text-[var(--ink)]">{p.weekday}</span>
          <span className="t-caps text-[var(--ink-2)]">{p.dayMonthYear}</span>
        </span>
      </div>
      <div className="td-line my-[14px]" aria-hidden />
      <div className="flex items-start justify-between">
        <div className="flex flex-col">
          <span className="t-title text-[var(--ink)]">{title}</span>
          {/* KD-124 (row 14): the app's calendar shows the week number (KD-467: of this clock's today). */}
          <span className="t-caption text-[var(--ink-2)]">{month === 0 ? `Week ${isoWeek(ref)}` : " "}</span>
        </div>
        <div className="flex gap-2">
          <button type="button" aria-label="Previous month" data-fly-first onClick={() => setMonth((m) => m - 1)} className="td-well grid h-7 w-7 place-items-center rounded-full">
            <KitChevronLeft16 aria-hidden style={{ width: 14, height: 14 }} />
          </button>
          <button type="button" aria-label="Next month" onClick={() => setMonth((m) => m + 1)} className="td-well grid h-7 w-7 place-items-center rounded-full">
            <KitChevronRight16 aria-hidden style={{ width: 14, height: 14 }} />
          </button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 text-center" role="grid" aria-label={title}>
        {DOW.map((d, i) => (
          <span key={i} className="t-caption pb-1 text-[var(--ink-2)]" aria-hidden>
            {d}
          </span>
        ))}
        {days.map((d) => {
          const inMonth = d.getMonth() === base.getMonth();
          const today = month === 0 && inMonth && d.getDate() === ref.getDate();
          return (
            <span key={d.toISOString()} className="relative grid h-[38px] place-items-center" role="gridcell" aria-current={today ? "date" : undefined}>
              <span className={`grid h-7 w-7 place-items-center rounded-full text-[12px] font-medium tabular-nums ${today ? "td-today" : inMonth ? "text-[var(--ink)]" : "text-[var(--ink-3)]"}`}>{d.getDate()}</span>
            </span>
          );
        })}
      </div>
      {/* Truth check (Lane 5, row 14): the app's flyout is the time, the date and the month; no events. */}
    </div>
  );
}

/* ---------- Show desktop (464:27682) ---------- */

/**
 * Round 25d (Figma 464:27682): the far end of the dock, after Edit: a 12px wide target with a
 * hairline divider at rest (never a bar that reads as a scrollbar); hover shows an 8px well.
 * Hover after
 * 500 ms the desk widgets fade to outlines (a peek). A click hides them; another
 * brings them back. The hero has no app windows, so the desk widgets stand in.
 */
export function ShowDesktop({ vertical }: { vertical: boolean }) {
  const [hidden, setHidden] = useState(false);
  const peek = useRef(0);
  const desk = () => document.querySelector<HTMLElement>("#top .desktop");
  const setPeek = (on: boolean) => {
    window.clearTimeout(peek.current);
    if (!on) return desk()?.removeAttribute("data-peek");
    peek.current = window.setTimeout(() => desk()?.setAttribute("data-peek", ""), 500);
  };
  return (
    <button
      type="button"
      data-part="show-desktop"
      aria-label={hidden ? "Bring the windows back" : "Show desktop"}
      aria-pressed={hidden}
      title="Show desktop"
      onPointerEnter={() => setPeek(true)}
      onPointerLeave={() => setPeek(false)}
      onBlur={() => setPeek(false)}
      onClick={() => {
        setPeek(false);
        const next = !hidden;
        setHidden(next);
        desk()?.toggleAttribute("data-desk-hidden", next);
      }}
      className={`td-showdesk relative shrink-0 self-center ${vertical ? "is-side h-3 w-11" : "h-11 w-3"} ${hidden ? "is-on" : ""}`}
    />
  );
}
