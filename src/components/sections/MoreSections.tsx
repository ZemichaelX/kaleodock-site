"use client";

import { SCENE_COUNT } from "@/lib/scenes";
import { toneForInk } from "@/lib/tone";
import { SECTION_DARK, SECTION_LIGHT, SectionHeader } from "@/components/sections/SectionHeader";
import { type ReactNode } from "react";
import { KitCheckCircle16 } from "@/components/icons/kitset/KitCheckCircle16";
import { KitMail16 } from "@/components/icons/kitset/KitMail16";
import { KitTimer16 } from "@/components/icons/kitset/KitTimer16";
import { FanMark } from "@/components/brand/Fan";
import { LaunchButton } from "@/components/LaunchSignup";
import { useLaunched, useSignupOpen } from "@/lib/useLaunched";
import { INSTALLER_FILE } from "@/lib/site";
import { AppIconOn, StartGlyph } from "@/components/icons";
import { subjectVars } from "@/lib/wallCrop";
import { TrialActions } from "@/components/TrialActions";
import { WALL_FILES, type WallFiles, type WallId } from "@/lib/wallFiles";
import { wallFile } from "@/lib/wallImages";
import "@/components/sections/wallpapers/wallCrop.css";
import "./glassSamples.css";
import { usePomodoro } from "@/components/hero/widgets";
import { GLASS_STYLES, SCENES, wallpaperCss, type AppId, type GlassStyle, type Scene } from "@/lib/scenes";
import { sectionScene } from "@/lib/sectionWalls";
import { useMedia, useScene } from "@/lib/state";
import { SEL } from "@/components/ui/Selected";

/** Round 17: a Scene's own wallpaper (the owner's pack) as a card-sized CSS background. */
function useRibbons(scene: Scene): string {
  return wallpaperCss(scene, "card");
}

/** The Island's Focus pill: the site's focus timer, so it agrees with the dock's ring under it (round 24b). */
function FocusLeft() {
  return <>Focus {usePomodoro().label}</>;
}


/* ---------- Four kinds of glass (Figma 144:4775 / 146:6158) ---------- */

/** The sample dock's apps after Start (Figma 144:4786): four from md up, three on phones. */
const SAMPLE_APPS: AppId[] = ["figma", "chrome", "spotify", "notion"];

/**
 * Round 25c (owner: no scaled-down screens in thumbnails): a dock drawn at its real size, the
 * Start mark and a few apps in 36 px tiles (28 on phones), on the glass its parent gives it.
 * The icons follow the glass's ink (`dark`: light ink on dark glass).
 */
function SampleDock({ apps, dark, size }: { apps: AppId[]; dark: boolean; size: number }) {
  return (
    <>
      <span className="lw-sample-tile">
        <StartGlyph size={size} />
      </span>
      {apps.map((a) => (
        <span key={a} className="lw-sample-tile">
          <AppIconOn app={a} size={size} dark={dark} />
        </span>
      ))}
    </>
  );
}

const STYLE_LINES: Record<GlassStyle, string> = {
  // Row 7 (KD-124): true for the hero's refracting glass and the app's clear one.
  clear: "Clear glass that lets your wallpaper through. The default.",
  prism: "Clear glass with a rim tinted by the Scene's accent colour.",
  frost: "Soft, blurred glass that keeps a busy wallpaper calm.",
  solid: "An opaque finish, for the most contrast.",
};

export function StylesSection() {
  const { scene: active, style, setStyle } = useScene();
  // Create's ribbons while no Scene is on; the hero keeps its own wallpaper.
  const scene = sectionScene(active, "styles");
  const wall = useRibbons(scene);
  // Phones show two cards a row: a shorter dock (two apps, the timer) keeps it legible.
  const md = useMedia("(min-width: 768px)", true);
  return (
    <section id="styles" className={`${SECTION_DARK} lw`} data-tone="dark">
      <SectionHeader className="!mb-8 md:!mb-14" wide title="Choose the glass: Clear, Prism, Frost or Solid" sub="The dock and the Island take the finish you pick. Try one here and the whole page switches to it." />
      <ul data-has-dock data-band="mixed" className="grid grid-cols-2 gap-x-4 gap-y-6 xl:grid-cols-4 xl:gap-y-0">
        {GLASS_STYLES.map((g) => {
          const on = g.id === style;
          return (
            <li key={g.id} className="flex min-w-0 flex-col">
              <div
                className="lw-glass-card relative h-[140px] overflow-hidden rounded-[14px] md:h-[220px] md:rounded-[16px]"
                data-on={on || undefined}
                data-tone={toneForInk(scene.ink)}
                style={{ background: wall }}
                aria-hidden
              >
                {/* Round 25c (Figma 144:4775, 146:6158): the Island's Focus pill and a dock at their real
                    size, in this card's finish, not a scaled-down desktop. A glass sample sits over the
                    wallpaper's sculpture: what each finish does to it is the difference between them. */}
                <span data-tone={g.id === "solid" ? "dark" : undefined} className={`lw-glass lw-sample-pill is-${g.id}`}>
                  <KitTimer16 className="lw-glass-icon h-[14px] w-[14px] shrink-0 md:h-4 md:w-4" />
                  <span className="whitespace-nowrap tabular-nums">
                    <FocusLeft />
                  </span>
                </span>
                <span data-tone={g.id === "solid" ? "dark" : undefined} className={`lw-glass lw-sample-dock is-${g.id}`}>
                  <SampleDock apps={md ? SAMPLE_APPS : SAMPLE_APPS.slice(0, 3)} dark={g.id === "solid" || scene.ink === "light"} size={md ? 22 : 17} />
                </span>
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
                  className={`lw-use h-7 shrink-0 rounded-[8px] px-2.5 text-[12px] font-medium leading-[16px] md:h-8 md:px-3 md:text-[14px] md:font-semibold md:leading-[18px] md:tracking-[-0.005em] ${on ? `is-on ${SEL}` : ""}`}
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
  { title: "Runs on top of Windows", body: "It doesn't patch Windows. Close it and your normal taskbar is back." },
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
 * KD-467 (owner, 26 Dec): Kaleo Dock's own figures, measured on a real PC with the dock in sight and
 * nothing clicked for 10 minutes, all its processes counted. The core chat measures them and sends
 * them; until they are here the card shows only the promise, never a figure nobody measured. No other
 * app is named or compared (the made-up Chrome, Spotify and Discord bars went for good).
 */
type Measured = {
  /** CPU when idle, e.g. "0.3%". */
  cpu: string;
  /** Memory when idle, e.g. "60 MB". */
  memory: string;
  /** Time from start to dock on screen, e.g. "0.8 s". */
  start: string;
  /** The PC: model, chip, memory, e.g. "Surface Laptop 5, Core i5-1235U, 8 GB". */
  machine: string;
};
const MEASURED: Measured | null = null;

function LightFigures() {
  const figures = MEASURED
    ? [
        { big: MEASURED.cpu, label: "CPU when idle" },
        { big: MEASURED.memory, label: "Memory when idle" },
        { big: MEASURED.start, label: "From start to dock on screen" },
      ]
    : [{ big: "Under 1%", label: "CPU when idle" }];
  return (
    <div className="lw-raised flex flex-col gap-6 rounded-[24px] p-6 md:gap-8 md:rounded-[28px] md:p-8">
      <dl className={`grid grid-cols-1 gap-6 md:gap-10 ${figures.length > 1 ? "md:grid-cols-3" : ""}`}>
        {figures.map((f) => (
          <div key={f.label} className="flex flex-col gap-1.5 md:gap-2">
            {/* The term first for the list's sake; the figure shows above it. */}
            <dt className="t-body order-last text-[var(--page-ink-2)] md:text-[19px] md:leading-[28px] md:tracking-[-0.005em]">{f.label}</dt>
            <dd className="lw-under font-display text-[36px] font-medium leading-[38px] tracking-[-0.025em] tabular-nums md:text-[56px] md:leading-[58px] md:tracking-[-0.03em]">{f.big}</dd>
          </div>
        ))}
      </dl>
      {MEASURED && (
        <p className="t-small text-[var(--page-ink-2)]">
          Measured on a {MEASURED.machine}, Windows 11, Kaleo Dock 1.0, 10 minutes with the dock in sight and nothing clicked, all its processes counted.
        </p>
      )}
    </div>
  );
}

export function LightSection() {
  // KD-467: until the measured figures are in, the one figure stands on the left and the four promises
  // on the right (from 1024), so no wide card holds a single number; with the three figures the wide
  // card comes back, the promises in a row below it.
  const split = !MEASURED;
  const promises = (
    <ul className={`grid grid-cols-1 md:grid-cols-2 md:gap-x-10 md:gap-y-0 ${split ? "mt-6 md:mt-10 lg:mt-0" : "mt-6 md:mt-10 xl:grid-cols-4 xl:gap-x-8"}`}>
      {/* The headings share one row and the lines the next (subgrid), so a heading that takes two lines
          never pushes its line below its neighbours'. */}
      {PROMISES.map((x) => (
        <li key={x.title} className="flex flex-col gap-1 border-b border-[var(--page-line)] py-[18px] md:row-span-2 md:grid md:grid-rows-subgrid md:content-start md:gap-y-1 md:border-t md:border-b-0 md:py-6">
          <h3 className="t-h3 text-[var(--page-ink)]">{x.title}</h3>
          <p className="t-body text-[var(--page-ink-2)]">{x.body}</p>
        </li>
      ))}
    </ul>
  );
  return (
    <section id="light" className={`${SECTION_LIGHT} lw`} data-tone="light">
      {/* The owner's title (26 Dec): no claim in it; the figure stands in the card only. */}
      <SectionHeader className="!mb-8 md:!mb-12" wide title="It stays light on your PC" sub="Kaleo Dock sits on top of Windows and stays out of the way." />
      {split ? (
        <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-12">
          <LightFigures />
          {promises}
        </div>
      ) : (
        <>
          <LightFigures />
          {promises}
        </>
      )}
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
            <KitCheckCircle16 className="h-3.5 w-3.5" />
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

/** The setup desk's apps after Start (Figma 144:5019). */
const SETUP_APPS: AppId[] = ["chrome", "vscode", "notion", "spotify"];

/**
 * The Scene's wallpaper on the setup desk. Round 30 (Design): the Scene's own strip crop (300 x 96,
 * 1x and 2x), cut so the sculpture sits clear of the dock: a plain centred cover. A wallpaper
 * without one (the Desktop) keeps its 16:9 picture, re-cropped (wallCrop.css, .lw-setup-desk).
 */
function SetupWall({ id }: { id: WallId }) {
  const strip = (WALL_FILES[id] as WallFiles).strip;
  if (strip) {
    const set = (fmt: "avif" | "webp") => strip.map((w, i) => `${wallFile(id, `strip-${w}`, fmt)} ${i + 1}x`).join(", ");
    return (
      <picture>
        <source type="image/avif" srcSet={set("avif")} />
        <img src={wallFile(id, `strip-${strip[0]}`, "webp")} srcSet={set("webp")} alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-0 h-full w-full rounded-[inherit] object-cover" />
      </picture>
    );
  }
  return (
    <picture>
      <source type="image/avif" srcSet={wallFile(id, "wall-1280", "avif")} />
      <img src={wallFile(id, "wall-1280", "webp")} alt="" loading="lazy" decoding="async" draggable={false} data-crop="full" className="wcrop-img" style={subjectVars(id, ["wall"])} />
    </picture>
  );
}

/** Step 3: a small desk wearing a Scene's ribbons; the keys under it switch the page's Scene. */
function SceneMock() {
  const { scene: active, setScene } = useScene();
  // Focus while no Scene is on (Figma: Focus ribbons, key 1 lit), else the Scene on screen.
  const scene = sectionScene(active, "setup");
  return (
    <div className="flex w-full flex-col items-center gap-2.5 md:gap-3">
      <div className="wcrop lw-setup-desk relative h-[84px] w-full max-w-[250px] rounded-[10px] md:h-24 md:max-w-[300px]" style={{ background: wallpaperCss(scene, "blur") }} data-tone={toneForInk(scene.ink)} aria-hidden>
        {/* Round 25c (Figma 144:5018, 146:6373): the Scene's wallpaper, cropped so its sculpture sits
            clear of the dock (wallCrop.css), and a dock at its real size (36 px tiles). */}
        {scene.image && <SetupWall id={scene.image} />}
        <span className="lw-glass lw-setup-dock is-clear">
          <SampleDock apps={SETUP_APPS} dark={scene.ink === "light"} size={22} />
        </span>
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
              title={s.name}
              className={`lw-key grid h-[26px] min-w-[21px] place-items-center rounded-[8px] px-[7px] text-[11px] font-medium leading-[14px] tabular-nums md:h-7 md:min-w-[25px] md:px-2 md:text-[12px] md:leading-4 ${on ? `is-on ${SEL}` : ""}`}
              // Round 25c (owner): the lit key is a page control, below the desk: the one selected style.
            >
              {/* The name is a hidden line, not an aria-label, so it never hides the key's own text (WCAG 2.5.3). */}
              <span aria-hidden>{on ? `${s.key} ${s.name}` : s.key}</span>
              <span className="sr-only">{`${s.name} scene, Alt + ${s.key}`}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const STEPS = [
  { n: 1, title: "Download", line: "Free for 7 days, every feature, no card. No account to make.", Mock: DownloadMock },
  { n: 2, title: "Install", line: "About 30 seconds, and nothing in Windows changes.", Mock: InstallMock },
  { n: 3, title: "Pick a Scene", line: `Press Alt + 1 to ${SCENE_COUNT}, or let it switch by app or time.`, Mock: SceneMock },
];

/**
 * Three steps as one journey: numbered nodes on a line (left to right from lg
 * up, top to bottom below), a soft light travelling along it, and a card
 * per step with a small mock: the download, the installer, the Scene keys.
 */
export function SetupSection() {
  const launched = useLaunched();
  const signupOpen = useSignupOpen();
  const cta = launched || signupOpen;
  return (
    <section id="setup" className={`${SECTION_DARK} lw`} data-tone="dark">
      <SectionHeader className="!mb-8 md:!mb-14" title="Set up in a minute" sub="Download, install, pick a Scene: one short journey from the download to your first Scene." />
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
        {/* KD-467: bright desk pictures inside a dark section, as the Widgets teaser (lib/navBand.ts): the nav
            keeps its Dark tone with the strong guard over them; unmarked, its light ink met a Focus wallpaper
            through the Buy pill (4.13:1, 1536 light launched). */}
        <ol data-band="mixed-dark" className="relative flex flex-col gap-5 lg:grid lg:grid-cols-3 lg:items-stretch">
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
      {/* One action for the whole journey: the launch email until launch, then Download free and Buy (round 31). */}
      {cta && (
        // Round 24b (owner): the same blue button and paper price chip as the hero and the nav,
        // in the page's own accent (round 25c: the only accent a section has).
        <div className="mt-8 flex flex-col items-center justify-center gap-3 md:mt-10 md:flex-row md:gap-4">
          {launched ? (
            <>
              <TrialActions layout="auto" theme="dark" className="lw-refund" />
            </>
          ) : (
            <LaunchButton target="hero" className="btn-primary t-button inline-flex h-[52px] items-center justify-center gap-2 rounded-[14px] px-[22px] max-md:w-full" icon={<KitMail16 aria-hidden />} />
          )}
        </div>
      )}
    </section>
  );
}
