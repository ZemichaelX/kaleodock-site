"use client";

import { useRouter } from "next/navigation";
import { Checkmark12Filled, Image16Regular, WeatherMoon16Regular, WeatherSunny16Regular } from "@fluentui/react-icons";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { WallpaperHeader, onTargetLower, type HeaderCounts } from "@/components/sections/wallpapers/WallpaperHeader";
import { useGallery } from "@/components/sections/wallpapers/WallpaperProvider";
import { pickWallpaper, requestPickerOpen, resetWallpaper, useScenePick, warmWallpaper } from "@/lib/customWallpaper";
import { BLUR } from "@/lib/paintedBlur";
import { SCENES, SCENE_BY_ID, type SceneId } from "@/lib/scenes";
import { CATEGORIES, findWallpaper, visible, type Gallery, type WallTone, type Wallpaper, type WallpaperCategory } from "@/lib/wallpapers";

/**
 * /wallpapers (Figma "Wallpapers - 1440" 159:8, "- 390" 159:520): the header
 * desktop (WallpaperHeader), a sticky bar of sets and tones, then every set.
 * No SceneProvider and no WebGL here.
 *
 * - "Apply to" picks where a wallpaper goes: your desktop or a Scene. Picks go
 *   to the same per-Scene store as the home page's teaser and the dock's picker
 *   (lib/customWallpaper.ts). Picking a tile saves it for that Scene, then the
 *   home page opens at the hero with the dock's picker open on it (the request
 *   rides along in sessionStorage).
 * - The target is in the address (?for=chill), so the home page's links open
 *   the page on the Scene that was on screen. The set is in the hash (#nature,
 *   #scenes; a single Scene's set, #focus, opens Scene sets at that set).
 * - Counts ("58 wallpapers in 14 sets") come from the gallery: visible
 *   wallpapers only, hidden ones never count.
 * - Thumbnails (480x300) load lazily at a fixed 16:10 over their average
 *   colour; the full image is fetched ahead on hover or focus.
 */

type SetId = "all" | "scenes" | WallpaperCategory;
type ToneFilter = "any" | WallTone;

const SET_NOTE: Partial<Record<WallpaperCategory, string>> = {
  abstract: "Flowing shapes and soft colour.",
  glass: "Light through glass, close up.",
  nature: "Mountains, dunes, lakes and sea.",
  cities: "Skylines from dawn to dusk.",
  space: "Nebulae, planets and deep sky.",
  minimal: "Quiet colour that stays out of the way.",
  classics: "Our own take on the deep blue look Windows made famous: glass petals and light through a window.",
};

/** Tiny blurred previews, where the export made them (round 14 paintings). */
const TILE_BLUR: Record<string, string> = {
  "classics/01": BLUR.classics01,
  "classics/02": BLUR.classics02,
  "classics/03": BLUR.classics03,
};

/** The suggestion on the header desktop while the target has no pick: Chill glass on your desktop (Figma), a Scene's own glass painting on a Scene. */
const SUGGEST: Record<SceneId, string> = { desktop: "chill/02", ...Object.fromEntries(SCENES.map((s) => [s.id, `${s.id}/02`])) } as Record<SceneId, string>;

const isTarget = (v: string | null): v is SceneId => !!v && v in SCENE_BY_ID;
const lookOf = (w: Wallpaper) => w.look ?? w.tone;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function WallpaperBrowser() {
  const gallery = useGallery();
  const sets = useMemo(() => CATEGORIES.filter((c) => visible(gallery[c.id]).length), [gallery]);
  const kinds = useMemo(() => sets.filter((s) => !s.scene), [sets]);
  const sceneSets = useMemo(() => sets.filter((s) => s.scene), [sets]);
  const counts: HeaderCounts = useMemo(
    () => ({
      total: sets.reduce((n, s) => n + visible(gallery[s.id]).length, 0),
      sets: sets.length,
      kinds: kinds.length,
      sceneSets: sceneSets.length,
      scenes: SCENES.length,
    }),
    [sets, kinds, sceneSets, gallery],
  );

  const [target, setTarget] = useState<SceneId>("desktop");
  const [set, setSet] = useState<SetId>("all");
  const [tone, setTone] = useState<ToneFilter>("any");
  const pick = useScenePick(target);
  const results = useRef<HTMLDivElement>(null);
  /** True while the results' top edge is above the screen (an IntersectionObserver keeps it). */
  const resultsAbove = useRef(false);

  // The target and the set from the address: on arrival, and when a link changes the hash.
  useEffect(() => {
    const read = () => {
      const q = new URLSearchParams(window.location.search).get("for");
      if (isTarget(q)) setTarget(q);
      const k = decodeURIComponent(window.location.hash.replace(/^#/, "")).toLowerCase();
      if (k === "scenes") setSet("scenes");
      else if (kinds.some((s) => s.id === k)) setSet(k as WallpaperCategory);
      else if (sceneSets.some((s) => s.id === k)) {
        setSet("scenes");
        // Once Scene sets have rendered (two frames after the state change), go to that set.
        requestAnimationFrame(() =>
          requestAnimationFrame(() => document.getElementById(`set-${k}`)?.scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" })),
        );
      }
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [kinds, sceneSets]);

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

  const chooseTarget = (t: SceneId) => {
    setTarget(t);
    writeUrl(t, set);
  };
  const chooseSet = (s: SetId) => {
    setSet(s);
    writeUrl(target, s);
    // Back to the top of the results, only when they start above the screen.
    if (resultsAbove.current) results.current?.scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" });
  };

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

  // The header desktop: the target's pick, or a suggestion.
  const picked = pick ? (findWallpaper(gallery, pick.id) ?? null) : null;
  const shown = picked ?? findWallpaper(gallery, SUGGEST[target]) ?? visible(gallery[(sceneSets[0] ?? kinds[0])?.id])[0] ?? null;
  const shownSet = shown ? (CATEGORIES.find((c) => c.id === shown.category)?.label ?? "") : "";

  const shownSets = set === "all" ? sets : set === "scenes" ? sceneSets : sets.filter((s) => s.id === set);
  const sections = shownSets
    .map((s) => ({ ...s, all: visible(gallery[s.id]), items: visible(gallery[s.id]).filter((w) => tone === "any" || lookOf(w) === tone) }))
    .filter((s) => s.items.length);
  const scene = SCENE_BY_ID[target];

  return (
    <div className="wpx" style={{ "--wpx-accent": scene.accent, "--wpx-on-accent": scene.accentInk } as CSSProperties}>
      <WallpaperHeader
        counts={counts}
        target={target}
        onTarget={chooseTarget}
        shown={shown}
        setLabel={shownSet}
        inUse={!!picked && picked.id === shown?.id}
        onUse={() => shown && onPick(shown)}
        onSee={() => {
          if (!shown) return;
          requestPickerOpen({ scene: target, id: shown.id }, { acrossPages: true });
          router.push("/");
        }}
        onReset={() => resetWallpaper(target)}
      />

      <div className="wpx-main">
        <FilterBar kinds={kinds} sceneSets={sceneSets} gallery={gallery} total={counts.total} set={set} onSet={chooseSet} tone={tone} onTone={setTone} />

        <div ref={results} className="wpx-results">
          {sections.map((s) => (
            <SetSection key={s.id} id={s.id} label={s.label} count={s.all.length} items={s.items} current={pick?.id ?? null} target={target} onPick={onPick} />
          ))}
          {!sections.length && (
            <p className="t-body text-[var(--kd-ink-secondary)]">
              No {tone} wallpapers here.{" "}
              <button type="button" onClick={() => setTone("any")} className="wpx-link">
                Show any tone
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

type Cat = (typeof CATEGORIES)[number];

/** Sets and tones, in one sticky bar. The sets scroll inside it when they don't fit. */
function FilterBar({
  kinds,
  sceneSets,
  gallery,
  total,
  set,
  onSet,
  tone,
  onTone,
}: {
  kinds: Cat[];
  sceneSets: Cat[];
  gallery: Gallery;
  total: number;
  set: SetId;
  onSet: (s: SetId) => void;
  tone: ToneFilter;
  onTone: (t: ToneFilter) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  // Keep the chosen chip in view inside the row, scrolling the row only (never the page).
  useEffect(() => {
    const s = strip.current;
    const b = s?.querySelector<HTMLElement>(`[data-key="${set}"]`);
    if (!s || !b) return;
    const left = b.offsetLeft - 8;
    const right = b.offsetLeft + b.offsetWidth + 8 - s.clientWidth;
    if (s.scrollLeft > left) s.scrollLeft = left;
    else if (s.scrollLeft < right) s.scrollLeft = right;
  }, [set]);
  const items: { s: SetId; label: string; count: number }[] = [
    { s: "all", label: "All", count: total },
    ...kinds.map((c) => ({ s: c.id as SetId, label: c.label, count: visible(gallery[c.id]).length })),
    ...(sceneSets.length ? [{ s: "scenes" as SetId, label: "Scene sets", count: sceneSets.reduce((n, c) => n + visible(gallery[c.id]).length, 0) }] : []),
  ];
  const tones: { t: ToneFilter; label: string }[] = [
    { t: "any", label: "Any tone" },
    { t: "light", label: "Light" },
    { t: "dark", label: "Dark" },
  ];
  return (
    <div className="wpx-bar">
      <nav aria-label="Wallpaper sets" className="min-w-0 flex-1">
        <div ref={strip} className="wpx-sets">
          {items.map(({ s, label, count }) => (
            <button key={s} type="button" data-key={s} onClick={() => onSet(s)} aria-current={set === s ? "true" : undefined} className="wpx-set">
              {s === "all" && <span className="wpx-set-dot" aria-hidden />}
              <span className="wpx-set-label">{label}</span>
              <span className="wpx-set-count tabular-nums">{count}</span>
            </button>
          ))}
        </div>
      </nav>
      <div role="group" aria-label="Tone" className="wpx-tones max-md:hidden">
        {tones.map(({ t, label }) => (
          <button key={t} type="button" aria-pressed={tone === t} onClick={() => onTone(t)} className="wpx-tone t-label">
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function SetSection({
  id,
  label,
  count,
  items,
  current,
  target,
  onPick,
}: {
  id: WallpaperCategory;
  label: string;
  count: number;
  items: Wallpaper[];
  current: string | null;
  target: SceneId;
  onPick: (w: Wallpaper) => void;
}) {
  const scene = id in SCENE_BY_ID ? SCENE_BY_ID[id as SceneId] : null;
  const note = scene ? `Made for the ${scene.name} Scene, in its colours.` : SET_NOTE[id];
  const shown = items.length === count ? `${count} wallpapers` : `${items.length} of ${count} wallpapers`;
  return (
    <section id={`set-${id}`} className="wpx-set-section" aria-labelledby={`set-${id}-h`}>
      <header className="wpx-set-head">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 id={`set-${id}-h`} className="t-h3 text-[var(--kd-ink-primary)]">
            {label}
          </h2>
          <span className="wpx-pill t-label">
            <Image16Regular aria-hidden />
            {shown}
          </span>
        </div>
        {note && <p className="wpx-note">{note}</p>}
      </header>
      <ul className="wpx-grid">
        {items.map((w) => (
          <Tile key={w.id} w={w} on={w.id === current} target={target} onPick={onPick} />
        ))}
      </ul>
    </section>
  );
}

const Tile = memo(function Tile({ w, on, target, onPick }: { w: Wallpaper; on: boolean; target: SceneId; onPick: (w: Wallpaper) => void }) {
  const look = lookOf(w);
  const blur = TILE_BLUR[w.id];
  const where = onTargetLower(target);
  const cta = target === "desktop" ? "Use on my desktop" : `Use on ${SCENE_BY_ID[target].name}`;
  return (
    <li className="min-w-0">
      <button
        type="button"
        aria-label={`${w.name}, ${look ?? ""} tone${on ? `, in use ${where}` : ""}. Use ${where}`}
        onClick={() => onPick(w)}
        onPointerEnter={() => warmWallpaper(w.full)}
        onFocus={() => warmWallpaper(w.full)}
        className={`wpx-tile ${on ? "is-on" : ""}`}
        style={{ background: `${blur ? `url(${blur}) center / cover no-repeat, ` : ""}${w.strip ?? "var(--kd-fill-track)"}` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- static 480x300 thumbnails, lazy and async; the image optimiser adds nothing here */}
        <img src={w.thumb} alt="" width={480} height={300} loading="lazy" decoding="async" draggable={false} className="wpx-img" />
        {on && (
          <span className="wpx-badge t-label">
            <Checkmark12Filled aria-hidden />
            In use
          </span>
        )}
        <span className="wpx-use t-label" aria-hidden>
          {on ? "See it on the desktop" : cta}
        </span>
      </button>
      <div className="wpx-meta">
        <p className="wpx-name">{w.name}</p>
        {look && (
          <span className="wpx-pill t-label max-md:hidden">
            {look === "dark" ? <WeatherMoon16Regular aria-hidden /> : <WeatherSunny16Regular aria-hidden />}
            {look === "dark" ? "Dark" : "Light"}
          </span>
        )}
      </div>
    </li>
  );
});
