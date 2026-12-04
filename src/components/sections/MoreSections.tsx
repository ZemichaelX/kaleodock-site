"use client";

import { SCENE_COUNT } from "@/lib/scenes";
import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import type { ComponentType, CSSProperties } from "react";
import { EyeOff20Regular, Games20Regular, Gauge20Regular, PersonProhibited20Regular, WindowShield20Regular } from "@fluentui/react-icons";
import { TrialButton } from "@/components/BuyButton";
import { Ring } from "@/components/hero/widgets";
import { AppIcon, StartGlyph } from "@/components/icons";
import { GLASS_STYLES, SCENES, wallpaperCss, type GlassStyle } from "@/lib/scenes";
import { sectionScene } from "@/lib/sectionWalls";
import { useScene } from "@/lib/state";


/* ---------- Styles ---------- */

const STYLE_LINES: Record<GlassStyle, string> = {
  clear: "Clean glass that bends the wallpaper at its edges. The default.",
  prism: "Clear glass with a rim tinted by the Scene's accent colour.",
  frost: "Soft, blurred glass that keeps a busy wallpaper calm.",
  solid: "An opaque dark finish, for the most contrast.",
};

const SOLID_INK = { "--ink": "#F6F2EA", "--ink-rgb": "246 242 234" } as CSSProperties;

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

/* ---------- Bento: one 12-column grid for "Light on your PC" and "Set up in a minute" ---------- */

/**
 * Both sections sit on this same grid: 12 columns, 16px gaps, tiles that
 * stretch to the tallest in their row so tops and bottoms line up. Tiles have
 * 16px padding and keep their content clear of every edge.
 */
const BENTO = "grid grid-cols-12 gap-4";
const TILE = "bento-tile flex min-w-0 flex-col rounded-[16px] p-4";
const TILE_TITLE = "font-display text-[20px] font-medium leading-[24px] tracking-[-0.01em] text-[var(--page-ink)]";
const TILE_LINE = "mt-1 text-[14.5px] leading-[21px] text-[var(--page-ink-2)]";

function TileIcon({ icon: Icon }: { icon: ComponentType<{ className?: string }> }) {
  return (
    <span className="bento-icon grid h-9 w-9 shrink-0 place-items-center rounded-[8px]" aria-hidden>
      <Icon className="h-5 w-5" />
    </span>
  );
}

/* ---------- Light on your PC ---------- */

/** Only the promises in docs/decisions.md ("Promises we can make"). */
const PROMISES: { title: string; body: string; icon: ComponentType<{ className?: string }> }[] = [
  { title: "No telemetry", body: "No usage data is collected or sent.", icon: EyeOff20Regular },
  { title: "No account", body: "Install it and use it. Nothing to sign up for.", icon: PersonProhibited20Regular },
  { title: "Steps aside in games", body: "A fullscreen game gets the whole screen.", icon: Games20Regular },
  { title: "Never modifies Windows", body: "Close it and your normal taskbar is back.", icon: WindowShield20Regular },
];

export function LightSection() {
  return (
    <section id="light" className={SECTION}>
      <SectionHeader title="Light on your PC." sub="Kaleo Dock sits on top of Windows and stays out of the way. These are promises, not benchmarks." />
      <ul className={`${BENTO} lg:auto-rows-[minmax(168px,auto)]`}>
        <li className={`${TILE} col-span-12 lg:col-span-6 lg:row-span-2`}>
          <div className="flex items-center gap-3">
            <TileIcon icon={Gauge20Regular} />
            <h3 className={TILE_TITLE}>CPU when idle</h3>
          </div>
          {/* The row height comes from the small tiles; the number takes the middle of whatever
              height is left, so there is never one tall empty band above the meter. */}
          <div className="flex flex-1 items-center py-6">
            <p className="font-display text-[88px] font-medium leading-[0.9] tracking-[-0.04em] text-[var(--page-ink)] md:text-[120px]">
              &lt;1<span className="align-top text-[0.55em]">%</span>
            </p>
          </div>
          {/* The meter: the whole bar is 100% of your CPU; the sliver is what Kaleo Dock uses at rest. */}
          <div aria-hidden>
            <div className="bento-meter relative h-3 overflow-hidden rounded-[4px]">
              <div className="absolute inset-y-0 left-0 w-[1%] min-w-[4px] rounded-[4px] bg-[var(--accent)]" />
            </div>
            <div className="mt-2 flex justify-between text-[12px] tabular-nums text-[var(--page-ink-3)]">
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>
          <p className="mt-3 text-[14.5px] leading-[21px] text-[var(--page-ink-2)]">The whole bar is your CPU. At rest, Kaleo Dock uses under 1% of it.</p>
        </li>
        {PROMISES.map((x) => (
          <li key={x.title} className={`${TILE} col-span-12 sm:col-span-6 lg:col-span-3`}>
            <TileIcon icon={x.icon} />
            <div className="mt-auto pt-6">
              <h3 className={TILE_TITLE}>{x.title}</h3>
              <p className={`${TILE_LINE} min-h-[42px]`}>{x.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- Set up in a minute ---------- */

function StepNumber({ n }: { n: number }) {
  return (
    <span className="bento-icon grid h-9 w-9 shrink-0 place-items-center rounded-[8px] font-display text-[17px] font-medium tabular-nums" aria-hidden>
      {n}
    </span>
  );
}

export function SetupSection() {
  const { scene, setScene } = useScene();
  return (
    <section id="setup" className={SECTION}>
      <SectionHeader title="Set up in a minute." sub="Three steps from download to your first Scene." />
      <ol className={BENTO}>
        <li className={`${TILE} col-span-12 md:col-span-4`}>
          <StepNumber n={1} />
          <h3 className={`${TILE_TITLE} mt-6`}>Download</h3>
          <p className={TILE_LINE}>Get the free trial. Every feature, for 7 days.</p>
          <div className="mt-auto pt-6">
            <TrialButton className="btn-primary inline-flex h-11 w-fit items-center rounded-[12px] px-5 text-[14.5px] font-semibold">Download free trial</TrialButton>
          </div>
        </li>
        <li className={`${TILE} col-span-12 md:col-span-4`}>
          <StepNumber n={2} />
          <h3 className={`${TILE_TITLE} mt-6`}>Install</h3>
          <p className={TILE_LINE}>About 30 seconds, and nothing in Windows changes.</p>
          <div className="mt-auto pt-6" aria-hidden>
            <div className="bento-meter h-3 overflow-hidden rounded-[4px]">
              <div className="install-bar h-full rounded-[4px] bg-[var(--accent)]" />
            </div>
            <div className="mt-2 flex justify-between text-[12px] tabular-nums text-[var(--page-ink-3)]">
              <span>Installing</span>
              <span>about 30 s</span>
            </div>
          </div>
        </li>
        <li className={`${TILE} col-span-12 md:col-span-4`}>
          <StepNumber n={3} />
          <h3 className={`${TILE_TITLE} mt-6`}>Pick a Scene</h3>
          <p className={TILE_LINE}>Press Alt + 1 to {SCENE_COUNT}, or let Scenes switch by app or time of day. Try it here.</p>
          <div className="mt-auto flex flex-wrap gap-1.5 pt-6" role="group" aria-label="Scenes">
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
                  className={`grid h-9 min-w-9 place-items-center rounded-[8px] px-2.5 text-[13px] font-semibold tabular-nums ${on ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "btn-page-ghost"}`}
                >
                  {on ? `${s.key} ${s.name}` : s.key}
                </button>
              );
            })}
          </div>
        </li>
      </ol>
    </section>
  );
}
