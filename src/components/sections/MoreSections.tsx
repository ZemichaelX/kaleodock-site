"use client";

import type { CSSProperties } from "react";
import { TrialButton } from "@/components/BuyButton";
import { Ring } from "@/components/hero/widgets";
import { AppIcon, StartGlyph } from "@/components/icons";
import { GLASS_STYLES, SCENES, wallpaperCss, type GlassStyle } from "@/lib/scenes";
import { useScene } from "@/lib/state";

const H2 = "font-display text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-[var(--page-ink)] md:text-[48px]";
const LEAD = "max-w-[36em] text-[16px] leading-[25px] text-[var(--page-ink-2)]";

/* ---------- Styles ---------- */

const STYLE_LINES: Record<GlassStyle, string> = {
  clear: "Clean glass that bends the wallpaper at its edges. The default.",
  prism: "Clear glass with a rim tinted by the Scene's accent colour.",
  frost: "Soft, blurred glass that keeps a busy wallpaper calm.",
  solid: "An opaque dark finish, for the most contrast.",
};

const SOLID_INK = { "--ink": "#F6F2EA", "--ink-rgb": "246 242 234" } as CSSProperties;

export function StylesSection() {
  const { scene, style, setStyle } = useScene();
  return (
    <section id="styles" className="scroll-mt-6 px-4 pb-20 pt-10 md:px-[max(24px,4vw)] md:pb-24 md:pt-12">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end lg:gap-16">
        <h2 className={H2}>Four kinds of glass.</h2>
        <p className={LEAD}>The dock and the Island come in four finishes. Pick one here and the whole page switches to it.</p>
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
                  <span className={`demo-glass is-${g.id} flex h-12 items-center gap-1.5 px-2`} style={{ borderRadius: 16, ...(g.id === "solid" ? SOLID_INK : {}) }}>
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

const PROMISES = [
  { title: "No telemetry", body: "Kaleo Dock doesn't track what you do or send usage data anywhere." },
  { title: "No account", body: "Install it and use it. There's nothing to sign up for." },
  { title: "Steps aside in games", body: "When a game goes fullscreen, the dock gets out of the way." },
  { title: "Never modifies Windows", body: "It runs on top of Windows. Close it and your normal taskbar is back." },
];

export function LightSection() {
  return (
    <section id="light" className="scroll-mt-6 px-4 pb-20 pt-10 md:px-[max(24px,4vw)] md:pb-24 md:pt-12">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          <h2 className={H2}>Light on your PC.</h2>
          <div className="mt-10">
            <div className="font-display text-[88px] font-medium leading-none tracking-[-0.04em] text-[var(--page-ink)] md:text-[120px]">
              &lt;1<span className="text-[0.55em] align-top">%</span>
            </div>
            <p className="mt-3 text-[16px] text-[var(--page-ink-2)]">CPU when idle.</p>
            <div className="mt-6 h-2 max-w-[360px] overflow-hidden rounded-[2px] bg-[color-mix(in_srgb,var(--page-ink)_10%,transparent)]" aria-hidden>
              <div className="h-full w-[1%] min-w-[3px] rounded-[2px] bg-[var(--accent)]" />
            </div>
            <p className="mt-2 max-w-[360px] text-[12.5px] text-[var(--page-ink-3)]">The whole bar is 100% of your CPU.</p>
          </div>
        </div>
        <ul className="divide-y divide-[var(--page-line)] self-end border-y border-[var(--page-line)]">
          {PROMISES.map((p) => (
            <li key={p.title} className="grid gap-1 py-6 md:grid-cols-[220px_1fr] md:gap-8">
              <h3 className="font-display text-[22px] font-medium tracking-[-0.01em] text-[var(--page-ink)]">{p.title}</h3>
              <p className="text-[15.5px] leading-[24px] text-[var(--page-ink-2)]">{p.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Set up in a minute ---------- */

export function SetupSection() {
  const { scene, setScene } = useScene();
  return (
    <section id="setup" className="scroll-mt-6 px-4 pb-20 pt-10 md:px-[max(24px,4vw)] md:pb-24 md:pt-12">
      <h2 className={H2}>Set up in a minute.</h2>
      <ol className="mt-10 grid gap-4 md:grid-cols-3">
        <li className="setup-step flex flex-col rounded-[16px] p-6">
          <span className="text-[13px] font-semibold text-[var(--page-ink-3)]">1</span>
          <h3 className="mt-6 font-display text-[24px] font-medium text-[var(--page-ink)]">Download</h3>
          <p className="mt-2 text-[15px] leading-[23px] text-[var(--page-ink-2)]">Get the free trial. Every feature, for 7 days.</p>
          <TrialButton className="btn-primary mt-auto inline-flex h-11 w-fit items-center rounded-[12px] px-5 text-[14.5px] font-semibold">Download free trial</TrialButton>
        </li>
        <li className="setup-step flex flex-col rounded-[16px] p-6">
          <span className="text-[13px] font-semibold text-[var(--page-ink-3)]">2</span>
          <h3 className="mt-6 font-display text-[24px] font-medium text-[var(--page-ink)]">Install</h3>
          <p className="mt-2 text-[15px] leading-[23px] text-[var(--page-ink-2)]">It takes about 30 seconds and changes nothing in Windows.</p>
          <div className="mt-auto pt-6" aria-hidden>
            <div className="h-2 overflow-hidden rounded-[2px] bg-[color-mix(in_srgb,var(--page-ink)_10%,transparent)]">
              <div className="install-bar h-full rounded-[2px] bg-[var(--accent)]" />
            </div>
            <div className="mt-2 flex justify-between text-[12px] tabular-nums text-[var(--page-ink-3)]">
              <span>Installing</span>
              <span>about 30 s</span>
            </div>
          </div>
        </li>
        <li className="setup-step flex flex-col rounded-[16px] p-6">
          <span className="text-[13px] font-semibold text-[var(--page-ink-3)]">3</span>
          <h3 className="mt-6 font-display text-[24px] font-medium text-[var(--page-ink)]">Pick a scene</h3>
          <p className="mt-2 text-[15px] leading-[23px] text-[var(--page-ink-2)]">Press Alt + 1 to 5, or let Scenes switch by app or time of day. Try it here.</p>
          <div className="mt-auto flex flex-wrap gap-1.5 pt-6">
            {SCENES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setScene(s.id)}
                aria-pressed={s.id === scene.id}
                className={`h-8 rounded-[8px] px-2.5 text-[12.5px] font-semibold ${s.id === scene.id ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "btn-page-ghost"}`}
              >
                {s.key} {s.name}
              </button>
            ))}
          </div>
        </li>
      </ol>
    </section>
  );
}
