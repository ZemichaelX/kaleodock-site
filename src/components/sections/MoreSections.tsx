"use client";

import { SCENE_COUNT } from "@/lib/scenes";
import { toneForInk } from "@/lib/tone";
import { SECTION_DARK, SECTION_LIGHT, SectionHeader } from "@/components/sections/SectionHeader";
import { useMemo, type CSSProperties, type ReactNode } from "react";
import { CheckmarkCircle16Regular, Mail16Regular, Timer16Regular } from "@fluentui/react-icons";
import { FanMark } from "@/components/brand/Fan";
import { BuyButton } from "@/components/BuyButton";
import { PriceChip } from "@/components/PriceChip";
import { RefundNote } from "@/components/RefundNote";
import { LaunchButton } from "@/components/LaunchSignup";
import { useLaunched, useSignupOpen } from "@/lib/useLaunched";
import { INSTALLER_FILE } from "@/lib/site";
import { AppIcon } from "@/components/icons";
import { DockMini, type MiniTrayPart } from "@/components/dock/DockFace";
import { usePomodoro } from "@/components/hero/widgets";
import { GLASS_STYLES, SCENES, wallpaperCss, type AppId, type GlassStyle, type Scene, type WidgetId } from "@/lib/scenes";
import { sectionAccentVars, sectionScene } from "@/lib/sectionWalls";
import { useMedia, useScene, useTick } from "@/lib/state";

/** Round 17: a Scene's own wallpaper (the owner's pack) as a card-sized CSS background. */
function useRibbons(scene: Scene): string {
  return wallpaperCss(scene, "card");
}

/** The Island's Focus pill: the site's focus timer, so it agrees with the dock's ring under it (round 24b). */
function FocusLeft() {
  return <>Focus {usePomodoro().label}</>;
}

/** The small docks' widgets (dock/DockFace, DockMini): the Focus timer's ring and the calendar's date tile; the ring alone where room is short. */
const MINI_WIDE: WidgetId[] = ["pomodoro", "calendar"];
const MINI_PHONE: WidgetId[] = ["pomodoro"];
/** Two cards a row on phones: the bell and the compact clock, so the dock stays big enough to read. */
const MINI_TRAY_PHONE: MiniTrayPart[] = ["bell", "clock-compact"];

/* ---------- Four kinds of glass (Figma 144:4775 / 146:6158) ---------- */

const STYLE_LINES: Record<GlassStyle, string> = {
  clear: "Clean glass that bends the wallpaper at its edges. The default.",
  prism: "Clear glass with a rim tinted by the Scene's accent colour.",
  frost: "Soft, blurred glass that keeps a busy wallpaper calm.",
  solid: "An opaque dark finish, for the most contrast.",
};

export function StylesSection() {
  const { scene: active, style, setStyle } = useScene();
  // Create's ribbons while no Scene is on; the hero keeps its own wallpaper.
  const scene = sectionScene(active, "styles");
  const wall = useRibbons(scene);
  const vars = useMemo(() => sectionAccentVars(active, "styles", "dark"), [active]);
  // Phones show two cards a row: a shorter dock (two apps, the timer) keeps it legible.
  const md = useMedia("(min-width: 768px)", true);
  return (
    <section id="styles" className={`${SECTION_DARK} lw`} data-tone="dark" style={vars}>
      <SectionHeader className="!mb-8 md:!mb-14" title="Four kinds of glass." sub="The dock and the Island come in four finishes. Pick one here and the whole page switches to it." />
      <ul data-has-dock className="grid grid-cols-2 gap-x-4 gap-y-6 xl:grid-cols-4 xl:gap-y-0">
        {GLASS_STYLES.map((g) => {
          const on = g.id === style;
          return (
            <li key={g.id} className="flex min-w-0 flex-col">
              <div
                className="lw-glass-card relative h-[140px] overflow-hidden rounded-[16px] md:h-[220px]"
                data-on={on || undefined}
                data-tone={toneForInk(scene.ink)}
                style={{ background: wall }}
                aria-hidden
              >
                <div className="absolute inset-x-0 top-[13px] flex justify-center px-2 md:top-5">
                  <span data-tone={g.id === "solid" ? "dark" : undefined} className={`lw-glass is-${g.id} flex items-center gap-1.5 rounded-[12px] py-1.5 pl-2 pr-2.5 md:gap-2 md:rounded-[16px] md:py-2 md:pl-2.5 md:pr-3.5`}>
                    <Timer16Regular className="lw-glass-icon h-[14px] w-[14px] shrink-0 md:h-4 md:w-4" />
                    <span className="whitespace-nowrap text-[12px] font-semibold leading-[16px] tabular-nums md:text-[14px] md:leading-[18px] md:tracking-[-0.005em]">
                      <FocusLeft />
                    </span>
                  </span>
                </div>
                {/* Round 24b (C): the hero's dock at this scale (dock/DockFace), in this card's finish. */}
                <div data-own-dock className="absolute inset-x-0 bottom-[13px] md:bottom-5">
                  <DockMini scene={scene.id} ink={g.id === "solid" ? "light" : scene.ink} glass={g.id} apps={md ? 3 : 2} widgets={md ? MINI_WIDE : MINI_PHONE} tray={md ? undefined : MINI_TRAY_PHONE} fill={0.9} />
                </div>
              </div>
              <div className="mt-2.5 flex items-start justify-between gap-3 md:mt-4">
                <div className="min-w-0 md:pt-0">
                  <h3 className="lw-card-title pt-[5px] text-[var(--page-ink)] md:pt-0">{g.label}</h3>
                  <p className="t-small mt-1 text-[var(--page-ink-2)] max-md:hidden">{STYLE_LINES[g.id]}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setStyle(g.id)}
                  aria-pressed={on}
                  aria-label={on ? `${g.label}, in use` : `Use ${g.label}`}
                  className={`lw-use h-7 shrink-0 rounded-[8px] px-2.5 text-[12px] font-medium leading-[16px] md:h-8 md:px-3 md:text-[14px] md:font-semibold md:leading-[18px] md:tracking-[-0.005em] ${on ? "is-on" : ""}`}
                >
                  {on ? "In use" : "Use"}
                </button>
              </div>
              <p className="t-small mt-2.5 text-[var(--page-ink-2)] md:hidden">{STYLE_LINES[g.id]}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------- Light on your PC (Figma 125:1051 / 128:1563) ---------- */

/** Only the promises in docs/claude/decisions.md. */
const PROMISES: { title: string; body: ReactNode }[] = [
  { title: "Steps aside in games", body: "A fullscreen game gets the whole screen." },
  { title: "Never modifies Windows", body: "Close it and your normal taskbar is back." },
  {
    title: "No account",
    body: (
      <>
        Install it and use it.<span className="max-md:hidden"> Nothing to sign up for.</span>
      </>
    ),
  },
  { title: "No telemetry", body: "Your usage stays on your PC." },
];

/**
 * An illustration in the style of Task Manager: everyday apps with made-up,
 * gently moving figures, and Kaleo Dock at its promise (under 1% CPU when
 * idle). Labelled as an illustration; the only claim is the promise.
 */
const PROCS: { id: string; name: string; app?: AppId; base: number; swing: number }[] = [
  { id: "chrome", name: "Chrome", app: "chrome", base: 3.9, swing: 1.2 },
  { id: "spotify", name: "Spotify", app: "spotify", base: 1.2, swing: 0.4 },
  { id: "discord", name: "Discord", app: "discord", base: 0.7, swing: 0.3 },
  { id: "kaleo", name: "Kaleo Dock", base: 0.3, swing: 0.1 },
];
/** The track's full width, in % CPU (Figma: 3.9% fills about half). */
const TRACK = 8;

function ProcessReadout() {
  const tick = useTick();
  return (
    <ul className="flex flex-col gap-2.5" aria-label="An illustration of CPU use by app">
      {PROCS.map((p, i) => {
        // A slow, made-up wobble per app; Kaleo Dock stays between 0.2 and 0.4%.
        const v = Math.max(0.1, p.base + Math.sin(tick * 0.9 + i * 1.7) * p.swing * 0.5 + Math.sin(tick * 0.37 + i) * p.swing * 0.3);
        const me = p.id === "kaleo";
        return (
          <li key={p.id} className="flex items-center gap-3">
            <span className="grid h-5 w-5 shrink-0 place-items-center" aria-hidden>
              {p.app ? <AppIcon app={p.app} size={20} /> : <FanMark size={20} variant="light" />}
            </span>
            <span className="t-title w-[110px] shrink-0 truncate tracking-[-0.005em] text-[var(--page-ink)]">{p.name}</span>
            <span className="lw-track relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-[3px]" aria-hidden>
              <span
                className={`lw-track-fill absolute inset-y-0 left-0 rounded-[3px] ${me ? "is-me" : ""}`}
                style={{ width: `${Math.min(100, (v / TRACK) * 100)}%` }}
              />
            </span>
            <span className="t-title w-10 shrink-0 text-right tabular-nums tracking-[-0.005em] text-[var(--page-ink)]">{v.toFixed(1)}%</span>
          </li>
        );
      })}
    </ul>
  );
}

export function LightSection() {
  const { scene: active } = useScene();
  const vars = useMemo(() => sectionAccentVars(active, "light", "light"), [active]);
  return (
    <section id="light" className={`${SECTION_LIGHT} lw`} data-tone="light" style={vars}>
      <SectionHeader
        className="!mb-8 md:!mb-12"
        title="Light on your PC."
        sub={
          <>
            Kaleo Dock sits on top of Windows and stays out of the way. <span className="md:hidden">Promises, not benchmarks.</span>
            <span className="max-md:hidden">These are our promises, not benchmarks.</span>
          </>
        }
      />
      <div className="flex flex-col gap-8 lg:flex-row lg:items-stretch lg:gap-14">
        <div className="lw-raised flex flex-col gap-1.5 rounded-[24px] p-6 md:justify-between md:gap-10 md:rounded-[28px] md:p-7 lg:w-[520px] lg:shrink-0">
          <p className="flex flex-col gap-1.5 md:flex-row md:items-baseline md:gap-1.5">
            <span className="lw-under font-display text-[36px] font-medium leading-[38px] tracking-[-0.025em] md:text-[56px] md:leading-[58px] md:tracking-[-0.03em]">Under 1%</span>
            <span className="t-body text-[var(--page-ink-2)] md:text-[19px] md:leading-[28px] md:tracking-[-0.005em]">CPU when idle</span>
          </p>
          <div className="max-md:hidden">
            <ProcessReadout />
          </div>
          <p className="t-small text-[var(--page-ink-2)] max-md:hidden">An illustration, not a measurement.</p>
        </div>
        <ul className="min-w-0 flex-1">
          {PROMISES.map((x, i) => (
            <li
              key={x.title}
              className={`flex flex-col gap-1 border-b border-[var(--page-line)] py-[18px] md:py-[26px] xl:flex-row xl:items-baseline xl:gap-6 ${i === 0 ? "md:border-t" : ""}`}
            >
              <h3 className="t-h3 text-[var(--page-ink)] xl:w-[300px] xl:shrink-0">{x.title}</h3>
              <p className="t-body min-w-0 flex-1 text-[var(--page-ink-2)]">{x.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Set up in a minute (Figma 144:4956 / 146:6317) ---------- */

/** The small dark card the mocks sit on (chip/base over the well). */
function MockCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`lw-mock-card flex w-full flex-col rounded-[12px] p-[13px] md:p-[14px] ${className}`}>{children}</div>;
}

/** Step 1: the finished download, as the browser's downloads list shows it. */
function DownloadMock() {
  return (
    <MockCard className="max-w-[250px] gap-2 md:max-w-[290px] md:gap-2.5">
      <p className="lw-caption">Downloads</p>
      <div className="flex items-center gap-2 md:gap-2.5">
        <span className="shrink-0 max-md:hidden">
          <FanMark size={28} variant="dark" />
        </span>
        <span className="shrink-0 md:hidden">
          <FanMark size={24} variant="dark" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[13px] font-semibold leading-4 tracking-[-0.005em] text-[var(--page-ink)] md:text-[14px] md:leading-[18px]">{INSTALLER_FILE}</span>
          <span className="lw-caption flex items-center gap-1">
            <CheckmarkCircle16Regular className="h-3.5 w-3.5" />
            Done
          </span>
        </span>
        <span className="lw-mark t-label shrink-0 rounded-[8px] px-2.5 py-[5px] md:px-3 md:py-1.5">Open</span>
      </div>
    </MockCard>
  );
}

/** Step 2: a small installer window, about 30 seconds, nothing in Windows changes. */
function InstallMock() {
  return (
    <MockCard className="max-w-[250px] gap-2 md:max-w-[290px] md:gap-2.5">
      <p className="lw-caption flex items-center gap-2">
        <FanMark size={16} variant="dark" />
        Kaleo Dock Setup
      </p>
      <p className="t-title tracking-[-0.005em] text-[var(--page-ink)]">Installing</p>
      <span className="lw-bar block h-1.5 overflow-hidden rounded-[3px]">
        <span className="block h-full w-[69%]">
          <span className="lw-bar-fill block h-full rounded-[3px]" />
        </span>
      </span>
      <p className="lw-caption">About 30 seconds</p>
    </MockCard>
  );
}

/** Step 3: a small desk wearing a Scene's ribbons; the keys under it switch the page's Scene. */
function SceneMock() {
  const { scene: active, setScene } = useScene();
  // Focus while no Scene is on (Figma: Focus ribbons, key 1 lit), else the Scene on screen.
  const scene = sectionScene(active, "setup");
  const wall = useRibbons(scene);
  return (
    <div className="flex w-full flex-col items-center gap-2.5 md:gap-3">
      <div className="relative h-[84px] w-full max-w-[250px] overflow-hidden rounded-[10px] md:h-24 md:max-w-[300px]" style={{ background: wall }} data-tone={toneForInk(scene.ink)} aria-hidden>
        {/* Round 24b (C): the hero's dock at this scale (dock/DockFace), for the Scene on the desk. */}
        <div className="absolute inset-x-0 bottom-[8px]">
          <DockMini scene={scene.id} ink={scene.ink} apps={3} widgets={MINI_PHONE} fill={0.9} />
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-1" role="group" aria-label="Scenes">
        {SCENES.map((s) => {
          const on = s.id === scene.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setScene(s.id)}
              aria-pressed={s.id === active.id}
              aria-label={`${s.name} scene, Alt + ${s.key}`}
              title={s.name}
              className={`lw-key grid h-[26px] min-w-[21px] place-items-center rounded-[8px] px-[7px] text-[11px] font-medium leading-[14px] tabular-nums md:h-7 md:min-w-[25px] md:px-2 md:text-[12px] md:leading-4 ${on ? "is-on" : ""}`}
              // Round 24b (owner): the lit key wears its own Scene's colour (Focus teal), not the section's accent.
              style={on ? ({ "--mark": s.accent, "--on-mark": s.accentInk } as CSSProperties) : undefined}
            >
              {on ? `${s.key} ${s.name}` : s.key}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const STEPS = [
  { n: 1, title: "Download", line: "It starts right after checkout, and the link comes by email too. No account to make.", Mock: DownloadMock },
  { n: 2, title: "Install", line: "About 30 seconds, and nothing in Windows changes.", Mock: InstallMock },
  { n: 3, title: "Pick a Scene", line: `Press Alt + 1 to ${SCENE_COUNT}, or let it switch by app or time.`, Mock: SceneMock },
];

/**
 * Three steps as one journey: numbered nodes on a line (left to right from lg
 * up, top to bottom below), a soft light travelling along it, and a card
 * per step with a small mock: the download, the installer, the Scene keys.
 */
export function SetupSection() {
  const { scene: active } = useScene();
  const vars = useMemo(() => sectionAccentVars(active, "setup", "dark"), [active]);
  const launched = useLaunched();
  const signupOpen = useSignupOpen();
  const cta = launched || signupOpen;
  return (
    <section id="setup" className={`${SECTION_DARK} lw`} data-tone="dark" style={vars as CSSProperties}>
      <SectionHeader className="!mb-8 md:!mb-14" title="Set up in a minute." sub="Download, install, pick a Scene: one short journey from checkout to your first Scene." />
      <div className="relative">
        {/* The nodes' row from lg up, with the line from the first node to the last. */}
        <div className="relative mb-4 grid grid-cols-3 gap-5 max-lg:hidden" aria-hidden>
          <span className="lw-line absolute left-[calc(100%/6)] right-[calc(100%/6)] top-[19px] h-[2px]">
            <span className="lw-line-run absolute inset-0" />
          </span>
          {STEPS.map(({ n }) => (
            <span key={n} className="flex justify-center">
              <span className="lw-node t-d-s relative grid h-10 w-10 place-items-center rounded-full">{n}</span>
            </span>
          ))}
        </div>
        <ol className="relative flex flex-col gap-5 lg:grid lg:grid-cols-3 lg:items-stretch">
          {STEPS.map(({ n, title, line, Mock }) => (
            <li key={n} className="relative flex min-w-0 gap-3.5">
              {/* Below lg: the line runs down from this node to the next one (20px gap, 20px to its centre). */}
              {n < STEPS.length && (
                <span className="lw-line absolute -bottom-10 left-[19px] top-5 w-[2px] lg:hidden" aria-hidden>
                  <span className="lw-line-run is-y absolute inset-0" />
                </span>
              )}
              <span className="lw-node t-d-s relative z-[1] grid h-10 w-10 shrink-0 place-items-center rounded-full lg:hidden" aria-hidden>
                {n}
              </span>
              <div className="lw-step flex min-w-0 flex-1 flex-col overflow-hidden rounded-[16px] lg:h-full">
                <div className="lw-well flex items-center justify-center px-[26px] py-5 md:h-[188px] md:px-5 md:py-6" aria-hidden={n < 3 || undefined}>
                  <Mock />
                </div>
                <div className="flex flex-col gap-1 px-[18px] pb-[18px] pt-4 md:gap-1.5 md:px-6 md:pb-6 md:pt-5">
                  <h3 className="t-d-s tracking-[-0.01em] text-[var(--page-ink)]">
                    <span className="sr-only">Step {n}: </span>
                    {title}
                  </h3>
                  <p className="t-small text-pretty text-[var(--page-ink-2)]">{line}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
      {/* One action for the whole journey: the launch email until launch, then Get the app with the Refund note (round 24). */}
      {cta && (
        // Round 24b (owner): the same blue button and paper price chip as the hero and the nav,
        // in the page's own accent, not the section's.
        <div className="mt-8 flex flex-col items-center justify-center gap-3 md:mt-10 md:flex-row md:gap-4" style={{ "--accent": active.accent, "--accent-ink": active.accentInk, "--kd-accent-chip": active.accentChip, "--kd-accent-on": active.accentInk } as CSSProperties}>
          {launched ? (
            <>
              <BuyButton theme="dark" className="btn-primary t-button inline-flex h-[52px] items-center justify-between gap-4 rounded-[14px] pl-5 pr-[5px] max-md:w-full">
                Get the app
                <PriceChip className="hi-price-chip h-[42px] justify-center rounded-[10px] px-2.5" />
              </BuyButton>
              <RefundNote className="lw-refund" />
            </>
          ) : (
            <LaunchButton target="hero" className="btn-primary t-button inline-flex h-[52px] items-center justify-center gap-2 rounded-[14px] px-[22px] max-md:w-full" icon={<Mail16Regular aria-hidden />} />
          )}
        </div>
      )}
    </section>
  );
}
