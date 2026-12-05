"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/state";

/**
 * "Live wallpapers, coming soon": three slow loops made of painted CSS layers.
 * Transform and opacity only, so the compositor runs them without repainting.
 *
 * - They run only while the row is on screen (an IntersectionObserver sets
 *   data-run; without it every animation is paused). The row lives on
 *   /wallpapers (WallpaperBrowser.tsx), outside the home page's SceneProvider.
 * - With reduced motion they are still pictures (data-still: no animations at all).
 */

/** A wave path that repeats every 600 units, drawn twice across 1200, so sliding it by half loops seamlessly. */
function wavePath(amp: number, cycles: number, base: number, phase: number) {
  const pts: string[] = [];
  for (let x = 0; x <= 1200; x += 20) {
    const t = (x / 600) * Math.PI * 2;
    const y = base + amp * Math.sin(t * cycles + phase) + amp * 0.35 * Math.sin(t * cycles * 2 + phase * 1.7);
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return `M0,120 L${pts.join(" L")} L1200,120 Z`;
}

const WAVES = [
  { d: wavePath(9, 1, 52, 0.4), fill: "#3E7F86" },
  { d: wavePath(11, 2, 70, 1.3), fill: "#24596A" },
  { d: wavePath(8, 1, 88, 2.6), fill: "#143847" },
];

const HILLS = "M0,120 L0,86 C120,70 210,74 300,82 C390,90 470,64 560,62 C650,60 720,80 800,84 C880,88 940,72 1000,70 L1000,120 Z";
const HILLS_NEAR = "M0,120 L0,100 C140,92 260,104 380,98 C500,92 600,80 720,88 C840,96 920,90 1000,94 L1000,120 Z";

function Tide() {
  return (
    <div className="wp-live-card wp-tide">
      <div className="wp-tide-sun" />
      {WAVES.map((w, i) => (
        <div key={i} className={`wp-tide-wave wp-tide-wave-${i}`}>
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden>
            <path d={w.d} fill={w.fill} />
          </svg>
        </div>
      ))}
    </div>
  );
}

function Aurora() {
  return (
    <div className="wp-live-card wp-aurora">
      <div className="wp-stars" />
      <div className="wp-aurora-band wp-aurora-band-0" />
      <div className="wp-aurora-band wp-aurora-band-1" />
      <svg className="wp-live-ground" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden>
        <path d={HILLS} fill="#0A1A22" />
        <path d={HILLS_NEAR} fill="#050D12" />
      </svg>
    </div>
  );
}

function NightSky() {
  return (
    <div className="wp-live-card wp-night">
      <div className="wp-night-sky" />
      <div className="wp-night-moon" />
      <svg className="wp-live-ground" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden>
        <path d={HILLS_NEAR} fill="#0B0F17" />
      </svg>
    </div>
  );
}

const LOOPS = [
  { id: "tide", name: "Tide", line: "Waves rolling in under a low sun.", el: <Tide /> },
  { id: "aurora", name: "Aurora", line: "Northern lights drifting over the hills.", el: <Aurora /> },
  { id: "night", name: "Night sky", line: "Stars wheeling slowly overhead.", el: <NightSky /> },
];

export function LiveRow() {
  // A media query, not the Scene context: the row lives on /wallpapers, outside SceneProvider.
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  return (
    // On desktop the row sits on the gallery's four columns: the title in the first, the three loops in the rest.
    <div className="mt-12 md:mt-14 lg:grid lg:grid-cols-4 lg:gap-x-4">
      <div className="mb-6 max-w-[62ch] lg:mb-0 lg:pr-4">
        <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-[24px] font-medium leading-[1.15] tracking-[-0.02em] text-[var(--page-ink)] md:text-[30px]">
          Live wallpapers
          <span className="wp-soon rounded-[8px] px-2 py-1 font-sans text-[11.5px] font-semibold uppercase leading-none tracking-[0.08em]">Coming soon</span>
        </h3>
        <p className="mt-2 text-[14.5px] leading-[22px] text-[var(--page-ink-2)]">Slow, quiet motion behind your windows. A first look:</p>
      </div>
      {/* Phones: a swipe row with snap, the next loop peeking in. sm and up: three columns. */}
      <div
        ref={ref}
        role="group"
        aria-label="Live wallpapers"
        // On phones it scrolls sideways: focusable, so the arrow keys scroll it too.
        tabIndex={0}
        className="wp-live wp-live-row rounded-[12px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] -mx-[var(--site-pad)] flex snap-x snap-mandatory scroll-px-[var(--site-pad)] gap-3 overflow-x-auto px-[var(--site-pad)] pb-1 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:col-span-3"
        data-run={onScreen && !reduced ? "" : undefined}
        data-still={reduced ? "" : undefined}
      >
        {LOOPS.map((l) => (
          <figure key={l.id} className="w-[78%] min-w-0 shrink-0 snap-start sm:w-auto sm:shrink">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[16px]" aria-hidden>
              {l.el}
            </div>
            <figcaption className="mt-3">
              <span className="block text-[14.5px] font-semibold text-[var(--page-ink)]">{l.name}</span>
              <span className="block text-[13.5px] leading-[20px] text-[var(--page-ink-2)]">{l.line}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
