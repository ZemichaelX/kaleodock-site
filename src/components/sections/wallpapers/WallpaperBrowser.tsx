"use client";

import { useRouter } from "next/navigation";
import { Checkmark12Filled, Image16Regular, WeatherMoon16Regular, WeatherSunny16Regular } from "@fluentui/react-icons";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WallpaperHeader, onTargetLower, type HeaderCounts } from "@/components/sections/wallpapers/WallpaperHeader";
import { useGallery } from "@/components/sections/wallpapers/WallpaperProvider";
import { isOwnWallpaper, useSystemDark, pickWallpaper, requestPickerOpen, resetWallpaper, useScenePick, wallpaperSrc, warmWallpaper } from "@/lib/customWallpaper";
import { ThumbImg } from "@/components/sections/wallpapers/ThumbImg";
import { BLUR } from "@/lib/paintedBlur";
import { SCENES, SCENE_BY_ID, type SceneId } from "@/lib/scenes";
import { CATEGORIES, findWallpaper, visible, type Gallery, type WallTone, type Wallpaper, type WallpaperCategory } from "@/lib/wallpapers";
import { SEL, SEL_GROUP } from "@/components/ui/Selected";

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
 * - Counts ("72 wallpapers in 14 sets") come from the gallery: visible
 *   wallpapers only, hidden ones never count, and each wallpaper once (round 23:
 *   Studio glass lists each Scene's 01 again). Round 23 (Figma "Wallpapers"): the page
 *   shows the seven kinds and the seven Scene sets; the Desktop set (Four petals) stays
 *   the desktop's own and in the home page's picker, not a set here.
 * - Thumbnails (480x300) load lazily at a fixed 16:10 over their average
 *   colour; the full image is fetched ahead on hover or focus.
 */

type SetId = "all" | "scenes" | WallpaperCategory;
type ToneFilter = "any" | WallTone;

const SET_NOTE: Partial<Record<WallpaperCategory, string>> = {
  desktop: "Four petals is the default. Four petals at night is its dark pair.",
  abstract: "Flowing shapes and soft colour.",
  glass: "Glass sculptures in a studio, one for each Scene, plus a few more.",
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

/**
 * The wallpaper on the header desktop while the target has no pick. Round 17: the target's
 * own (Four petals on your desktop, each Scene's from the owner's pack).
 */
function ownOf(gallery: Gallery, target: SceneId): Wallpaper | null {
  for (const c of CATEGORIES) {
    const w = visible(gallery[c.id]).find((x) => isOwnWallpaper(target, x));
    if (w) return w;
  }
  return null;
}

const isTarget = (v: string | null): v is SceneId => !!v && v in SCENE_BY_ID;
const lookOf = (w: Wallpaper) => w.look ?? w.tone;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function WallpaperBrowser() {
  const gallery = useGallery();
  const sets = useMemo(() => CATEGORIES.filter((c) => c.id !== "desktop" && visible(gallery[c.id]).length), [gallery]);
  const kinds = useMemo(() => sets.filter((s) => !s.scene), [sets]);
  const sceneSets = useMemo(() => sets.filter((s) => s.scene), [sets]);
  const counts: HeaderCounts = useMemo(
    () => ({
      total: new Set(sets.flatMap((s) => visible(gallery[s.id]).map((w) => w.id))).size,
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
  // Re-renders when the system's dark mode changes the Desktop's own (round 17).
  useSystemDark();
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
  const own = ownOf(gallery, target);
  const shown = picked ?? own ?? visible(gallery[(sceneSets[0] ?? kinds[0])?.id])[0] ?? null;
  // What the target wears now: its pick, else its own wallpaper.
  const wearing = pick?.id ?? own?.id ?? null;
  const shownSet = shown ? (CATEGORIES.find((c) => c.id === shown.category)?.label ?? "") : "";

  const shownSets = set === "all" ? sets : set === "scenes" ? sceneSets : sets.filter((s) => s.id === set);
  const perSet = shownSets
    .map((s) => ({ ...s, all: visible(gallery[s.id]), items: visible(gallery[s.id]).filter((w) => tone === "any" || lookOf(w) === tone) }))
    .filter((s) => s.items.length);
  // Round 17: each Scene's set is its one wallpaper from the owner's pack. Seven one-tile
  // sections read as gaps, so Scene sets of one show together, each tile naming its Scene.
  const single = perSet.filter((s) => s.scene && s.all.length === 1);
  const sections: (Omit<(typeof perSet)[number], "id"> & { id: WallpaperCategory | "scenes"; merged?: true })[] =
    single.length > 1
      ? [
          ...perSet.filter((s) => !single.includes(s)),
          { id: "scenes", label: "Scene sets", all: single.flatMap((s) => s.all), items: single.flatMap((s) => s.items), merged: true },
        ]
      : perSet;

  // Round 25c: the page's accent (the Desktop's here), not the target Scene's: lib/accent.ts.
  return (
    <div className="wpx">
      <WallpaperHeader
        counts={counts}
        target={target}
        onTarget={chooseTarget}
        shown={shown}
        setLabel={shownSet}
        inUse={!!shown && shown.id === wearing}
        own={!picked}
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
            <SetSection key={s.id} id={s.id} label={s.label} count={s.all.length} items={s.items} current={wearing} target={target} onPick={onPick} merged={s.merged} />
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
    <div className="wpx-bar" data-tone="light">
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
      <div role="group" aria-label="Tone" className={`wpx-tones ${SEL_GROUP} max-md:hidden`}>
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
  merged = false,
}: {
  id: WallpaperCategory | "scenes";
  label: string;
  count: number;
  items: Wallpaper[];
  current: string | null;
  target: SceneId;
  onPick: (w: Wallpaper) => void;
  /** Every Scene's set at once (one wallpaper each): each tile names its Scene, and carries its set's anchor. */
  merged?: boolean;
}) {
  const scene = id !== "desktop" && id !== "scenes" && id in SCENE_BY_ID ? SCENE_BY_ID[id as SceneId] : null;
  const note = merged ? "Each Scene's own wallpaper, made in its colours." : scene ? `Made for the ${scene.name} Scene, in its colours.` : SET_NOTE[id as WallpaperCategory];
  const plural = (n: number) => `${n} wallpaper${n === 1 ? "" : "s"}`;
  const shown = items.length === count ? plural(count) : `${items.length} of ${plural(count)}`;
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
          <Tile key={w.id} w={w} on={w.id === current} target={target} onPick={onPick} sceneOf={merged ? SCENE_BY_ID[w.category as SceneId]?.name : undefined} />
        ))}
      </ul>
    </section>
  );
}

const Tile = memo(function Tile({ w, on, target, onPick, sceneOf }: { w: Wallpaper; on: boolean; target: SceneId; onPick: (w: Wallpaper) => void; sceneOf?: string }) {
  const look = lookOf(w);
  const blur = w.blur ?? TILE_BLUR[w.id];
  // One of a light and dark pair (Four petals): labelled as the pair.
  const toneLabel = `${look === "dark" ? "Dark" : "Light"}${w.pair ? " pair" : ""}`;
  const where = onTargetLower(target);
  const cta = target === "desktop" ? "Use on my desktop" : `Use on ${SCENE_BY_ID[target].name}`;
  return (
    <li className="min-w-0" id={sceneOf ? `set-${w.category}` : undefined}>
      <button
        type="button"
        aria-label={`${w.name}, ${w.pair ? `the ${w.pair} one of a pair` : `${look ?? ""} tone`}${on ? `, in use ${where}` : ""}. Use ${where}`}
        onClick={() => onPick(w)}
        onPointerEnter={() => warmWallpaper(wallpaperSrc(w))}
        onFocus={() => warmWallpaper(wallpaperSrc(w))}
        className={`wpx-tile ${on ? "is-on" : ""}`}
        style={{ background: `${blur ? `url(${blur}) center / cover no-repeat, ` : ""}${w.strip ?? "var(--kd-fill-track)"}` }}
      >
        <ThumbImg src={w.thumb} avif={w.thumbAvif} alt={w.alt ?? ""} width={480} height={300} loading="lazy" decoding="async" className="wpx-img" />
        {on && (
          <span className={`wpx-badge ${SEL} t-label`}>
            <Checkmark12Filled aria-hidden />
            In use
          </span>
        )}
        <span className="wpx-use t-label" aria-hidden>
          {on ? "See it on the desktop" : cta}
        </span>
      </button>
      <div className="wpx-meta">
        <p className="wpx-name">
          {w.name}
          {sceneOf && <span className="wpx-scene-of">{sceneOf}</span>}
        </p>
        {look && (
          <span className={`wpx-pill t-label ${w.pair ? "" : "max-md:hidden"}`}>
            {look === "dark" ? <WeatherMoon16Regular aria-hidden /> : <WeatherSunny16Regular aria-hidden />}
            {toneLabel}
          </span>
        )}
      </div>
    </li>
  );
});
