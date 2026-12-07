"use client";

import { SCENE_COUNT } from "@/lib/scenes";
import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import type { ComponentType, CSSProperties } from "react";
import { CheckmarkCircle16Filled, EyeOff20Regular, Games20Regular, Gauge20Regular, PersonProhibited20Regular, WindowShield20Regular } from "@fluentui/react-icons";
import { FanAppIcon } from "@/components/brand/Fan";
import { TrialButton } from "@/components/BuyButton";
import { LaunchButton } from "@/components/LaunchSignup";
import { LAUNCHED } from "@/lib/launch";
import { DOWNLOAD_URL } from "@/lib/checkout";
import { INSTALLER_SIZE, installerFileName } from "@/lib/site";
import { Ring } from "@/components/hero/widgets";
import { AppIcon, StartGlyph } from "@/components/icons";
import { GLASS_STYLES, SCENES, wallpaperCss, type AppId, type GlassStyle } from "@/lib/scenes";
import { sectionScene } from "@/lib/sectionWalls";
import { useScene, useTick } from "@/lib/state";


/* ---------- Styles ---------- */

const STYLE_LINES: Record<GlassStyle, string> = {
  clear: "Clean glass that bends the wallpaper at its edges. The default.",
  prism: "Clear glass with a rim tinted by the Scene's accent colour.",
  frost: "Soft, blurred glass that keeps a busy wallpaper calm.",
  solid: "An opaque dark finish, for the most contrast.",
};

const SOLID_INK = { "--ink": "#F6F2EA", "--ink-rgb": "246 242 234", "--dg-bright": 0.8 } as CSSProperties;

export function StylesSection() {
  const { scene: active, style, setStyle } = useScene();
  // Create's wallpaper while no Scene is on; the hero keeps the landscape.
  const scene = sectionScene(active, "styles");
  return (
    <section id="styles" className={SECTION}>
      <SectionHeader title="Four kinds of glass." sub="The dock and the Island come in four finishes. Pick one here and the whole page switches to it." />
      <div data-has-dock className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {GLASS_STYLES.map((g) => {
          const active = g.id === style;
          return (
            <div key={g.id} className="flex flex-col">
              <div className="relative h-[220px] overflow-hidden rounded-[16px]" style={{ background: wallpaperCss(scene) }}>
                <div className="absolute inset-x-0 top-5 flex justify-center px-4">
                  <span className={`demo-glass is-${g.id} flex h-10 items-center gap-2.5 px-3.5 text-[13px]`} style={{ borderRadius: 16, ...(g.id === "solid" ? SOLID_INK : {}) }}>
                    <Ring progress={0.3} size={20} stroke={2.6} />
                    <span className="font-semibold tabular-nums text-[var(--ink)]">Focus 18:42</span>
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-5 flex justify-center px-4">
                  <span data-own-dock className={`demo-glass is-${g.id} flex h-12 items-center gap-1.5 px-2`} style={{ borderRadius: 16, ...(g.id === "solid" ? SOLID_INK : {}) }}>
                    <span className="grid h-8 w-8 place-items-center">
                      <StartGlyph size={20} />
                    </span>
                    {scene.apps.slice(0, 4).map((a) => (
                      <span key={a} className="grid h-8 w-8 place-items-center">
                        <AppIcon app={a} size={26} onDark={g.id === "solid" ? true : undefined} />
                      </span>
                    ))}
                  </span>
                </div>
              </div>
              <div className="mt-4 flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-[20px] font-medium text-[var(--page-ink)]">{g.label}</h3>
                  <p className="mt-1 text-[14px] leading-[21px] text-[var(--page-ink-2)]">{STYLE_LINES[g.id]}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setStyle(g.id)}
                  aria-pressed={active}
                  className={`h-8 shrink-0 rounded-[8px] px-3 text-[12.5px] font-semibold ${active ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "btn-page-ghost"}`}
                >
                  {active ? "In use" : "Use"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- Light on your PC ---------- */

/** Only the promises in docs/decisions.md ("Promises we can make"). */
const PROMISES: { title: string; body: string; icon: ComponentType<{ className?: string }> }[] = [
  { title: "No telemetry", body: "No usage data is collected or sent anywhere.", icon: EyeOff20Regular },
  { title: "No account", body: "Install it and use it. Nothing to sign up for.", icon: PersonProhibited20Regular },
  { title: "Steps aside in games", body: "A fullscreen game gets the whole screen to itself.", icon: Games20Regular },
  { title: "Never modifies Windows", body: "Close it and your normal taskbar is back.", icon: WindowShield20Regular },
];

/**
 * An illustration in the style of Task Manager's Processes list: everyday apps
 * with made-up, gently moving figures, and Kaleo Dock at its promise (under 1%
 * CPU at rest). Labelled as an illustration; the only claim is the promise.
 */
const PROCS: { id: string; name: string; app?: AppId; base: number; swing: number }[] = [
  { id: "chrome", name: "Chrome", app: "chrome", base: 3.4, swing: 1.4 },
  { id: "vscode", name: "Visual Studio Code", app: "vscode", base: 2.1, swing: 0.9 },
  { id: "spotify", name: "Spotify", app: "spotify", base: 1.2, swing: 0.5 },
  { id: "discord", name: "Discord", app: "discord", base: 0.9, swing: 0.4 },
  { id: "kaleo", name: "Kaleo Dock", base: 0.3, swing: 0.1 },
];

function ProcessReadout() {
  const tick = useTick();
  const rows = PROCS.map((p, i) => {
    // A slow, made-up wobble per app; Kaleo Dock stays between 0.2 and 0.4%.
    const v = Math.max(0.1, p.base + Math.sin(tick * 0.9 + i * 1.7) * p.swing * 0.5 + Math.sin(tick * 0.37 + i) * p.swing * 0.3);
    return { ...p, v };
  }).sort((a, b) => b.v - a.v);
  return (
    <div className="bento-tile flex h-full min-w-0 flex-col overflow-hidden rounded-[16px]">
      <div className="flex items-center gap-3 border-b border-[color-mix(in_srgb,var(--page-ink)_9%,transparent)] px-4 py-3">
        <span className="bento-icon grid h-8 w-8 shrink-0 place-items-center rounded-[8px]" aria-hidden>
          <Gauge20Regular className="h-[18px] w-[18px]" />
        </span>
        <p className="font-display text-[17px] font-medium text-[var(--page-ink)]">Processes</p>
        <span className="light-chip ml-auto rounded-[6px] px-2 py-0.5 text-[11.5px] font-semibold">Illustration</span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_88px_56px] items-center gap-x-3 px-4 pt-2.5 pb-1 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--page-ink-3)] sm:grid-cols-[minmax(0,1fr)_140px_64px]">
        <span>Name</span>
        <span aria-hidden />
        <span className="text-right">CPU</span>
      </div>
      <ul className="flex flex-1 flex-col justify-center gap-1 px-2 pb-2" aria-label="An illustration of CPU use by app">
        {rows.map((r) => {
          const me = r.id === "kaleo";
          return (
            <li key={r.id} className={`grid grid-cols-[minmax(0,1fr)_88px_56px] items-center gap-x-3 rounded-[10px] px-2 py-2 sm:grid-cols-[minmax(0,1fr)_140px_64px] ${me ? "light-me" : ""}`}>
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center" aria-hidden>
                  {r.app ? <AppIcon app={r.app} size={22} /> : <FanAppIcon size={22} />}
                </span>
                <span className={`truncate text-[14.5px] ${me ? "font-semibold text-[var(--page-ink)]" : "text-[var(--page-ink)]"}`}>{r.name}</span>
              </span>
              <span className="bento-meter relative h-1.5 overflow-hidden rounded-full" aria-hidden>
                <span className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-out" style={{ width: `${Math.min(100, r.v * 20)}%`, background: me ? "var(--accent)" : "color-mix(in srgb, var(--page-ink) 34%, transparent)" }} />
              </span>
              <span className={`text-right text-[14px] tabular-nums ${me ? "font-semibold text-[var(--accent-text,var(--page-ink))]" : "text-[var(--page-ink-2)]"}`}>{r.v.toFixed(1)}%</span>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-[color-mix(in_srgb,var(--page-ink)_9%,transparent)] px-4 py-3 text-[13.5px] leading-[19px] text-[var(--page-ink-2)]">
        An illustration, not a benchmark. Kaleo Dock&rsquo;s figure is our promise: under 1% CPU when it&rsquo;s idle.
      </p>
    </div>
  );
}

export function LightSection() {
  return (
    <section id="light" className={SECTION}>
      <SectionHeader title="Light on your PC." sub="Kaleo Dock sits on top of Windows and stays out of the way. These are our promises, not benchmarks." />
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-7">
          <ProcessReadout />
        </div>
        <ul className="col-span-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
          {PROMISES.map((x) => {
            const Icon = x.icon;
            return (
              <li key={x.title} className="bento-tile flex min-w-0 flex-col rounded-[16px] p-4 md:p-5">
                <span className="light-promise-icon grid h-10 w-10 place-items-center rounded-[12px]" aria-hidden>
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-[19px] font-medium leading-[24px] tracking-[-0.01em] text-[var(--page-ink)]">{x.title}</h3>
                <p className="mt-1 text-[14.5px] leading-[21px] text-[var(--page-ink-2)]">{x.body}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Set up in a minute ---------- */

/** Step 1: the finished download, as the browser's downloads list shows it: the file, its size, Open. */
function DownloadMock() {
  const size = INSTALLER_SIZE;
  return (
    <div className="setup-mock flex items-center justify-center p-4" aria-hidden>
      <div className="setup-card w-full max-w-[280px] rounded-[12px] p-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--page-ink-2)]">Downloads</p>
        <div className="mt-2.5 flex items-center gap-3">
          <span className="setup-file grid h-10 w-10 shrink-0 place-items-center rounded-[10px]">
            <FanAppIcon size={22} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] font-semibold text-[var(--page-ink)]">{installerFileName(DOWNLOAD_URL)}</span>
            <span className="mt-0.5 flex items-center gap-1 text-[12px] text-[var(--page-ink-2)]">
              <CheckmarkCircle16Filled className="h-3.5 w-3.5 text-[var(--accent)]" />
              {size ? `${size}, done` : "Done"}
            </span>
          </span>
          <span className="setup-open grid h-8 shrink-0 place-items-center rounded-[8px] px-3 text-[12.5px] font-semibold">Open</span>
        </div>
      </div>
    </div>
  );
}

/** Step 2: a small installer window, about 30 seconds, nothing in Windows changes. */
function InstallMock() {
  return (
    <div className="setup-mock flex items-center justify-center p-4" aria-hidden>
      <div className="setup-card w-full max-w-[260px] overflow-hidden rounded-[12px]">
        <div className="setup-titlebar flex h-7 items-center gap-2 px-3 text-[11.5px] font-semibold text-[var(--page-ink-2)]">
          <FanAppIcon size={14} />
          Kaleo Dock Setup
        </div>
        <div className="px-3 pb-3 pt-2.5">
          <p className="flex items-center justify-between text-[12.5px] font-semibold text-[var(--page-ink)]">
            <span className="setup-install-label">Installing</span>
            <span className="setup-done flex items-center gap-1 text-[var(--accent)]">
              <CheckmarkCircle16Filled />
              Ready
            </span>
          </p>
          <span className="setup-bar mt-2 block h-1.5 overflow-hidden rounded-full">
            <span className="setup-fill is-install block h-full rounded-full bg-[var(--accent)]" />
          </span>
          <p className="mt-2 text-[11.5px] tabular-nums text-[var(--page-ink-3)]">About 30 seconds</p>
        </div>
      </div>
    </div>
  );
}

/** Step 3: a small desk wearing the Scene picked here; the keys under it are real. */
function SceneMock() {
  const { scene, setScene } = useScene();
  return (
    <div className="setup-mock flex flex-col gap-2.5 p-3">
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[10px] transition-[background] duration-500" style={{ background: wallpaperCss(scene) }} aria-hidden>
        <span className="demo-glass is-clear absolute bottom-2 left-1/2 flex h-7 -translate-x-1/2 items-center gap-1 px-1.5" style={{ borderRadius: 9 }}>
          <StartGlyph size={14} />
          {scene.apps.slice(0, 4).map((a) => (
            <AppIcon key={a} app={a} size={16} />
          ))}
        </span>
      </div>
      <div className="flex shrink-0 flex-wrap gap-1" role="group" aria-label="Scenes">
        {SCENES.map((s) => {
          const on = s.id === scene.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setScene(s.id)}
              aria-pressed={on}
              aria-label={`${s.name} scene, Alt + ${s.key}`}
              title={s.name}
              className={`grid h-8 min-w-8 place-items-center rounded-[8px] px-2 text-[12.5px] font-semibold tabular-nums ${on ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "btn-page-ghost"}`}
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
  { n: 1, title: "Download", line: "Get the free trial. Every feature, for 7 days.", Mock: DownloadMock },
  { n: 2, title: "Install", line: "About 30 seconds, and nothing in Windows changes.", Mock: InstallMock },
  { n: 3, title: "Pick a Scene", line: `Press Alt + 1 to ${SCENE_COUNT}, or let Scenes switch by app or time of day. Try it here.`, Mock: SceneMock },
];

/**
 * Three steps as one journey: a line runs through numbered nodes, left to
 * right (top to bottom on phones), and a soft light travels along it. Each
 * step has a small working mock: the download, the installer, the Scene keys.
 */
export function SetupSection() {
  return (
    <section id="setup" className={SECTION}>
      <SectionHeader title="Set up in a minute." sub="Download, install, pick a Scene: one short journey from the trial to your first Scene." />
      <ol className="setup-journey relative grid gap-4 md:grid-cols-3 md:gap-5">
        {/* The line through the nodes: horizontal from md up, vertical on phones. */}
        <span className="setup-line pointer-events-none absolute max-md:bottom-6 max-md:left-[19px] max-md:top-6 max-md:w-[2px] md:left-[calc(16.66%)] md:right-[calc(16.66%)] md:top-[19px] md:h-[2px]" aria-hidden>
          <span className="setup-line-run absolute inset-0" />
        </span>
        {STEPS.map(({ n, title, line, Mock }) => (
          <li key={n} className="relative flex min-w-0 gap-4 md:flex-col md:items-center md:gap-0">
            <span className="setup-node relative z-[1] grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-[17px] font-medium tabular-nums" aria-hidden>
              {n}
            </span>
            <div className="bento-tile flex min-w-0 flex-1 flex-col overflow-hidden rounded-[16px] md:mt-4 md:w-full">
              <Mock />
              <div className="flex flex-1 flex-col px-4 pb-4 pt-1">
                <h3 className="font-display text-[19px] font-medium leading-[24px] tracking-[-0.01em] text-[var(--page-ink)]">
                  <span className="sr-only">Step {n}: </span>
                  {title}
                </h3>
                <p className="mt-1 text-[14.5px] leading-[21px] text-[var(--page-ink-2)]">{line}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
      {/* One action for the whole journey (round 11). */}
      <div className="mt-8 flex flex-col items-center gap-2 text-center md:mt-10">
        {LAUNCHED ? (
          <TrialButton className="btn-primary inline-flex h-12 items-center rounded-[12px] px-6 text-[15px] font-semibold">Download free trial</TrialButton>
        ) : (
          <LaunchButton className="btn-primary inline-flex h-12 items-center rounded-[12px] px-6 text-[15px] font-semibold" />
        )}
        <p className="text-[13px] text-[var(--page-ink-2)]">Windows 10 and 11. Every feature for 7 days.</p>
      </div>
    </section>
  );
}
