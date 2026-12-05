"use client";

import { useRouter } from "next/navigation";
import { ArrowCounterclockwise16Regular, Checkmark12Filled, FolderOpen20Regular, Video20Regular } from "@fluentui/react-icons";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { LiveRow } from "@/components/sections/wallpapers/LiveRow";
import { useGallery } from "@/components/sections/wallpapers/WallpaperProvider";
import { pickWallpaper, requestPickerOpen, resetWallpaper, useScenePick, warmWallpaper } from "@/lib/customWallpaper";
import { ALL_SCENES, SCENE_BY_ID, wallpaperCss, type SceneId } from "@/lib/scenes";
import { CATEGORIES, visible, type Gallery, type Wallpaper, type WallpaperCategory } from "@/lib/wallpapers";

/**
 * The full gallery, for /wallpapers (no hero desktop, no SceneProvider, no
 * WebGL): pick where a wallpaper goes ("Apply to": your desktop or one of
 * the Scenes), see it large, and pick from every set.
 *
 * - Picks go to the same per-Scene store as the home page's teaser and the
 *   dock's picker (lib/customWallpaper.ts), so a pick made here is on that
 *   Scene's hero desktop on the home page, and the other way round.
 * - The target is in the address (?for=chill), so the home page's links can
 *   open the page on the Scene that was on screen. The set is in the hash
 *   (#nature), like /widgets.
 * - Desktop: a sticky rail of sets with counts. Phones and tablets: a sticky
 *   row of chips. Thumbnails load lazily at a fixed 16:10; the preview loads
 *   the picked wallpaper's full image (fetched ahead on hover or focus).
 * - Nothing here reads layout on scroll or in a click: "back to the results"
 *   knows whether they start above the screen from an IntersectionObserver.
 */

type SetId = "all" | WallpaperCategory;

const TARGETS = ALL_SCENES;
const targetName = (id: SceneId) => (id === "desktop" ? "Your desktop" : SCENE_BY_ID[id].name);
/** "On your desktop", "On Focus": the badge on the picked thumbnail. */
const onTarget = (id: SceneId) => (id === "desktop" ? "On your desktop" : `On ${SCENE_BY_ID[id].name}`);
const isTarget = (v: string | null): v is SceneId => !!v && v in SCENE_BY_ID;

const SET_NOTE: Partial<Record<WallpaperCategory, string>> = {
  abstract: "Flowing shapes and soft colour.",
  glass: "Light through glass, close up.",
  nature: "Mountains, dunes, lakes and sea.",
  cities: "Skylines from dawn to dusk.",
  space: "Nebulae, planets and deep sky.",
  minimal: "Quiet colour that stays out of the way.",
};

function fromHash(h: string, sets: { id: WallpaperCategory }[]): SetId | null {
  const k = decodeURIComponent(h.replace(/^#/, "")).toLowerCase();
  return sets.find((s) => s.id === k)?.id ?? null;
}

export function WallpaperBrowser() {
  const gallery = useGallery();
  const sets = useMemo(() => CATEGORIES.filter((c) => visible(gallery[c.id]).length), [gallery]);
  const total = useMemo(() => sets.reduce((n, s) => n + visible(gallery[s.id]).length, 0), [sets, gallery]);
  const [target, setTarget] = useState<SceneId>("desktop");
  const [set, setSet] = useState<SetId>("all");
  const pick = useScenePick(target);
  const studio = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLDivElement>(null);
  /** True while the results' top edge is above the screen (an IntersectionObserver keeps it). */
  const resultsAbove = useRef(false);

  // The target and the set from the address: on arrival, and when a link changes the hash.
  useEffect(() => {
    const read = () => {
      const q = new URLSearchParams(window.location.search).get("for");
      if (isTarget(q)) setTarget(q);
      const s = fromHash(window.location.hash, sets);
      if (s) setSet(s);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [sets]);

  useEffect(() => {
    const el = results.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      resultsAbove.current = !e.isIntersecting && e.boundingClientRect.top < 0;
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const writeUrl = (t: SceneId, s: SetId) => {
    try {
      const q = t === "desktop" ? "" : `?for=${t}`;
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${q}${s === "all" ? "" : `#${s}`}`);
    } catch {
      // ignore: the address is a convenience
    }
  };

  const chooseTarget = useCallback(
    (t: SceneId) => {
      setTarget(t);
      writeUrl(t, set);
    },
    [set],
  );

  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const chooseSet = (s: SetId) => {
    setSet(s);
    writeUrl(target, s);
    // Back to the top of the results, only when they start above the screen.
    if (resultsAbove.current) results.current?.scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" });
  };
  const toStudio = () => studio.current?.scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" });
  const toLive = () => live.current?.scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" });

  // Round 10 (owner): a pick here goes to the home page's hero. The pick is saved
  // for the Scene in hand, then the home page opens at the hero with the dock's
  // picker open on it (the request rides along in sessionStorage).
  const router = useRouter();
  const onPick = useCallback(
    (w: Wallpaper) => {
      pickWallpaper(target, w);
      requestPickerOpen({ scene: target, id: w.id }, { acrossPages: true });
      router.push("/");
    },
    [target, router],
  );

  const shown = set === "all" ? sets : sets.filter((s) => s.id === set);
  const scene = SCENE_BY_ID[target];

  return (
    <div className="wpg" style={{ "--target": scene.accent } as CSSProperties}>
      <div className="lg:grid lg:grid-cols-[224px_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[240px_minmax(0,1fr)] xl:gap-12">
        <aside className="sticky top-[92px] flex max-h-[calc(100svh-116px)] flex-col self-start max-lg:hidden">
          <div className="wcat-rail-scroll kd-scroll min-h-0 overflow-y-auto pb-24" data-lenis-prevent>
            <Rail sets={sets} gallery={gallery} total={total} set={set} onSet={chooseSet} target={target} onTarget={toStudio} onLive={toLive} />
          </div>
        </aside>

        <div className="min-w-0">
          <div ref={studio} className="wpg-studio grid gap-5 md:grid-cols-[minmax(0,1.25fr)_minmax(250px,1fr)] md:gap-6 xl:gap-8">
            <Preview target={target} />
            <TargetPicker target={target} onChoose={chooseTarget} />
          </div>

          <ChipBar sets={sets} gallery={gallery} total={total} set={set} onSet={chooseSet} target={target} onTarget={toStudio} />

          <div ref={results} className="wpg-results pt-8 md:pt-10 lg:pt-12">
            <div className="flex flex-col gap-12 md:gap-14">
              {shown.map((s) => (
                <SetSection key={s.id} id={s.id} label={s.label} items={visible(gallery[s.id])} current={pick?.id ?? null} target={target} onPick={onPick} />
              ))}
            </div>

            <div ref={live} className="wpg-live">
              <LiveRow />
            </div>

            <div className="mt-10 flex max-w-[62ch] items-start gap-3 md:mt-12">
              <span className="mt-[3px] flex shrink-0 gap-1 text-[var(--page-ink-2)]" aria-hidden>
                <FolderOpen20Regular />
                <Video20Regular />
              </span>
              <p className="text-[14.5px] leading-[22px] text-[var(--page-ink-2)]">
                <strong className="font-semibold text-[var(--page-ink)]">Use your own folder or video.</strong> In the app, any Scene&rsquo;s wallpaper can be a folder of your images or a video.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The wallpaper on the chosen target, large: its pick (thumbnail at once, the full image over it once loaded), or its own. */
function Preview({ target }: { target: SceneId }) {
  const scene = SCENE_BY_ID[target];
  const pick = useScenePick(target);
  const [loaded, setLoaded] = useState<string | null>(null);
  const name = pick ? pick.name : target === "desktop" ? "The default wallpaper" : "Its own wallpaper";
  return (
    <figure className="wpg-preview relative aspect-[16/10] overflow-hidden rounded-[16px]">
      {!pick && <div className="absolute inset-0" style={{ background: wallpaperCss(scene) }} aria-hidden />}
      {pick && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- the thumbnail the grid already loaded, shown at once */}
          <img key={pick.thumb} src={pick.thumb} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element -- the full image, decoded off the main thread, fades in over it */}
          <img
            key={pick.src}
            src={pick.src}
            alt=""
            decoding="async"
            draggable={false}
            ref={(el) => {
              if (el?.complete && el.naturalWidth && loaded !== pick.src) setLoaded(pick.src);
            }}
            onLoad={() => setLoaded(pick.src)}
            className={`wpg-full absolute inset-0 h-full w-full object-cover ${loaded === pick.src ? "is-in" : ""}`}
          />
        </>
      )}
      <figcaption className="wpg-cap absolute bottom-3 left-3 flex h-9 max-w-[calc(100%-24px)] items-center gap-2 rounded-[12px] px-3 text-[13px] font-semibold md:bottom-4 md:left-4">
        <span className="wpg-dot h-2 w-2 shrink-0 rounded-full" style={{ background: scene.accent }} aria-hidden />
        <span className="whitespace-nowrap">{targetName(target)}</span>
        <span className="opacity-40" aria-hidden>
          &middot;
        </span>
        <span className="whitespace-nowrap font-medium">{name}</span>
      </figcaption>
      {target !== "desktop" && (
        <span className="absolute right-3 top-3 flex items-center gap-1 md:right-4 md:top-4" aria-hidden>
          <kbd className={`scene-kbd ${scene.ink === "light" ? "is-dark" : ""}`}>Alt</kbd>
          <kbd className={`scene-kbd ${scene.ink === "light" ? "is-dark" : ""}`}>{scene.key}</kbd>
        </span>
      )}
    </figure>
  );
}

/** "Apply to": your desktop and the seven Scenes, each with its current wallpaper. A radio group: arrow keys move, and choose. */
function TargetPicker({ target, onChoose }: { target: SceneId; onChoose: (t: SceneId) => void }) {
  const pick = useScenePick(target);
  const group = useRef<HTMLDivElement>(null);
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = TARGETS.length;
    const to =
      e.key === "ArrowDown" || e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowUp" || e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    onChoose(TARGETS[to].id);
    group.current?.querySelectorAll<HTMLElement>("[role=radio]")[to]?.focus();
  };
  return (
    <div className="flex min-w-0 flex-col">
      <p id="wpg-apply" className="mb-2.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--page-ink-3)]">
        Apply to
      </p>
      <div ref={group} role="radiogroup" aria-labelledby="wpg-apply" className="grid grid-cols-2 gap-1.5 md:grid-cols-1 md:gap-1">
        {TARGETS.map((s, i) => (
          <TargetRow key={s.id} id={s.id} on={s.id === target} onChoose={onChoose} onKey={(e) => onKey(e, i)} />
        ))}
      </div>
      {/* One fixed-height line, so nothing below moves when a pick is made or reset. */}
      <div className="mt-3 flex min-h-10 items-center" aria-live="polite">
        {pick ? (
          <button type="button" onClick={() => resetWallpaper(target)} className="btn-page-ghost flex h-9 items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-semibold">
            <ArrowCounterclockwise16Regular aria-hidden />
            {target === "desktop" ? "Use the default wallpaper" : "Use the Scene’s wallpaper"}
          </button>
        ) : (
          <p className="text-[13.5px] leading-[20px] text-[var(--page-ink-2)]">
            {target === "desktop" ? "Your desktop has the default wallpaper." : `${SCENE_BY_ID[target].name} has its own wallpaper.`} Pick one below.
          </p>
        )}
      </div>
    </div>
  );
}

function TargetRow({ id, on, onChoose, onKey }: { id: SceneId; on: boolean; onChoose: (t: SceneId) => void; onKey: (e: KeyboardEvent) => void }) {
  const s = SCENE_BY_ID[id];
  const pick = useScenePick(id);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      tabIndex={on ? 0 : -1}
      onClick={() => onChoose(id)}
      onKeyDown={onKey}
      className="wpg-target flex h-10 min-w-0 items-center gap-2.5 rounded-[8px] px-3 text-left text-[13.5px]"
      style={{ "--row": s.accent } as CSSProperties}
    >
      <span className="wpg-dot h-2 w-2 shrink-0 rounded-full" style={{ background: s.accent }} aria-hidden />
      <span className="whitespace-nowrap font-semibold">{targetName(id)}</span>
      <span className="ml-auto whitespace-nowrap text-[12.5px] text-[var(--page-ink-3)] max-md:hidden">{pick ? pick.name : id === "desktop" ? "Default" : "Its own"}</span>
    </button>
  );
}

type NavProps = { sets: typeof CATEGORIES; gallery: Gallery; total: number; set: SetId; onSet: (s: SetId) => void; target: SceneId; onTarget: () => void };

/** Desktop: what the picks go to (a button back to the selector), then the sets with counts. */
function Rail({ sets, gallery, total, set, onSet, target, onTarget, onLive }: NavProps & { onLive: () => void }) {
  const btn = (s: SetId, label: string, count: number, dot?: string) => (
    <button
      type="button"
      onClick={() => onSet(s)}
      aria-current={set === s ? "true" : undefined}
      className={`cat-rail-btn flex h-8 w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left text-[13.5px] ${s === "all" ? "font-semibold" : ""}`}
    >
      <span className="cat-rail-dot h-1.5 w-1.5 shrink-0 rounded-full" style={dot ? { background: dot } : undefined} aria-hidden />
      <span className="flex-1 whitespace-nowrap">{label}</span>
      <span className="cat-rail-count tabular-nums text-[12px]">{count}</span>
    </button>
  );
  const kinds = sets.filter((s) => !s.scene);
  const scenes = sets.filter((s) => s.scene);
  const head = "mb-1 mt-5 px-2.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--page-ink-3)]";
  return (
    <nav aria-label="Wallpaper sets">
      <button type="button" onClick={onTarget} className="wpg-rail-target mb-4 flex w-full flex-col items-start gap-0.5 rounded-[12px] px-3 py-2.5 text-left">
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--page-ink-3)]">Applying to</span>
        <span className="flex items-center gap-2 text-[14px] font-semibold text-[var(--page-ink)]">
          <span className="h-2 w-2 rounded-full" style={{ background: SCENE_BY_ID[target].accent }} aria-hidden />
          {targetName(target)}
        </span>
      </button>
      <ul className="flex flex-col gap-0.5">
        <li>{btn("all", "All wallpapers", total)}</li>
      </ul>
      <p className={head}>Kinds</p>
      <ul className="flex flex-col gap-0.5">
        {kinds.map((s) => (
          <li key={s.id}>{btn(s.id, s.label, visible(gallery[s.id]).length)}</li>
        ))}
      </ul>
      <p className={head}>Scene sets</p>
      <ul className="flex flex-col gap-0.5">
        {scenes.map((s) => (
          <li key={s.id}>{btn(s.id, s.label, visible(gallery[s.id]).length, SCENE_BY_ID[s.id as SceneId].accent)}</li>
        ))}
      </ul>
      <ul className="mt-5 flex flex-col gap-0.5">
        <li>
          <button type="button" onClick={onLive} className="cat-rail-btn flex h-8 w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left text-[13.5px]">
            <span className="cat-rail-dot h-1.5 w-1.5 shrink-0 rounded-full" aria-hidden />
            <span className="flex-1 whitespace-nowrap">Live wallpapers</span>
            <span className="cat-rail-count text-[12px]">Soon</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}

/** Phones and tablets: the target (back to the selector), then the sets as one sticky row of chips. */
function ChipBar({ sets, gallery, total, set, onSet, target, onTarget }: NavProps) {
  const strip = useRef<HTMLDivElement>(null);
  // Keep the chosen chip in view inside the row, scrolling the row only (never the
  // page). After the render, not in the click; nothing to do for "All", the first.
  useEffect(() => {
    const s = strip.current;
    const b = s?.querySelector<HTMLElement>(`[data-key="${set}"]`);
    if (!s || !b || set === "all") return;
    const pad = parseFloat(getComputedStyle(s).paddingLeft) || 16;
    const left = b.offsetLeft - s.offsetLeft - pad;
    const right = b.offsetLeft - s.offsetLeft + b.offsetWidth + pad - s.clientWidth;
    if (s.scrollLeft > left) s.scrollLeft = left;
    else if (s.scrollLeft < right) s.scrollLeft = right;
  }, [set]);
  const items: { s: SetId; label: string; count: number; dot?: string }[] = [
    { s: "all", label: "All", count: total },
    ...sets.map((c) => ({ s: c.id, label: c.label, count: visible(gallery[c.id]).length, dot: c.scene ? SCENE_BY_ID[c.id as SceneId].accent : undefined })),
  ];
  return (
    <div className="cat-tabs-bar wcat-bar sticky top-[68px] z-20 mt-6 py-1 lg:hidden">
      <nav aria-label="Wallpaper sets">
        <div ref={strip} className="wcat-chips flex items-center gap-1.5 overflow-x-auto overscroll-x-contain">
          <button type="button" onClick={onTarget} className="wpg-chip-target flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-semibold" aria-label={`Applying to ${targetName(target)}. Change`}>
            <span className="h-2 w-2 rounded-full" style={{ background: SCENE_BY_ID[target].accent }} aria-hidden />
            {targetName(target)}
          </button>
          <span className="mx-1 h-5 w-px shrink-0 bg-[var(--page-line)]" aria-hidden />
          {items.map(({ s, label, count, dot }) => (
            <button
              key={s}
              type="button"
              data-key={s}
              onClick={() => onSet(s)}
              aria-current={set === s ? "true" : undefined}
              className="wwall-chip flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium"
            >
              {dot && <span className="h-1.5 w-1.5 rounded-full" style={{ background: dot }} aria-hidden />}
              {label}
              <span className="wwall-chip-count tabular-nums text-[11.5px]">{count}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function SetSection({ id, label, items, current, target, onPick }: { id: WallpaperCategory; label: string; items: Wallpaper[]; current: string | null; target: SceneId; onPick: (w: Wallpaper) => void }) {
  const scene = id in SCENE_BY_ID ? SCENE_BY_ID[id as SceneId] : null;
  const note = scene ? `Made for the ${scene.name} Scene, in its colours.` : SET_NOTE[id];
  return (
    <section id={`set-${id}`} className="wpg-set" aria-labelledby={`set-${id}-h`}>
      <header className="mb-4">
        <div className="flex items-baseline gap-3">
          <h2 id={`set-${id}-h`} className="flex items-center gap-2.5 whitespace-nowrap font-display text-[22px] font-medium tracking-[-0.015em] text-[var(--page-ink)] md:text-[26px]">
            {scene && <span className="h-2.5 w-2.5 rounded-full" style={{ background: scene.accent }} aria-hidden />}
            {label}
          </h2>
          <span className="whitespace-nowrap text-[12.5px] tabular-nums text-[var(--page-ink-3)]">{items.length} wallpapers</span>
          <span className="h-px flex-1 self-center bg-[var(--page-line)]" aria-hidden />
        </div>
        {note && <p className="mt-1.5 max-w-[68ch] text-[14px] leading-[21px] text-[var(--page-ink-2)]">{note}</p>}
      </header>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:gap-x-4 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((w) => (
          <Tile key={w.id} w={w} on={w.id === current} target={target} onPick={onPick} />
        ))}
      </ul>
    </section>
  );
}

const Tile = memo(function Tile({ w, on, target, onPick }: { w: Wallpaper; on: boolean; target: SceneId; onPick: (w: Wallpaper) => void }) {
  return (
    <li className="min-w-0">
      <button
        type="button"
        aria-pressed={on}
        aria-label={`${w.name}: use on ${target === "desktop" ? "your desktop" : `the ${SCENE_BY_ID[target].name} Scene`}`}
        onClick={() => onPick(w)}
        onPointerEnter={() => warmWallpaper(w.full)}
        onFocus={() => warmWallpaper(w.full)}
        className="wpg-tile group relative block w-full overflow-hidden rounded-[12px]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- static 480x300 thumbnails, lazy and async; the image optimiser adds nothing here */}
        <img src={w.thumb} alt="" width={480} height={300} loading="lazy" decoding="async" draggable={false} className="wpg-img block aspect-[16/10] h-auto w-full object-cover" />
        {on && (
          <span className="wp-badge absolute left-2 top-2 flex h-6 items-center gap-1 rounded-[8px] px-2 text-[11.5px] font-semibold">
            <Checkmark12Filled aria-hidden />
            {onTarget(target)}
          </span>
        )}
      </button>
      <p className="mt-2 text-[13.5px] font-medium leading-[18px] text-[var(--page-ink)]">{w.name}</p>
    </li>
  );
});
