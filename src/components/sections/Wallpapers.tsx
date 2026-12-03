"use client";

import { ArrowCounterclockwise16Regular, ArrowUp16Regular, Checkmark12Filled, FolderOpen20Regular, Video20Regular } from "@fluentui/react-icons";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { LiveRow } from "@/components/sections/wallpapers/LiveRow";
import { useGallery } from "@/components/sections/wallpapers/WallpaperProvider";
import { pickWallpaper, resetWallpaper, useScenePick } from "@/lib/customWallpaper";
import { SCENE_BY_ID, wallpaperCss, type Scene } from "@/lib/scenes";
import { scrollToY } from "@/lib/smoothScroll";
import { useScene } from "@/lib/state";
import { CATEGORIES, visible, type Gallery, type Wallpaper, type WallpaperCategory } from "@/lib/wallpapers";

/**
 * Wallpapers: a gallery in tabs (six kinds, then one per Scene). Clicking a
 * wallpaper puts it on the hero desktop at the top of the page, refracted by
 * the glass, for the Scene on screen. Each Scene keeps its own pick, shared
 * with the dock's wallpaper picker (lib/customWallpaper.ts).
 *
 * The list is lib/wallpapers.ts, read from WallpaperProvider (the `gallery`
 * prop Experience still passes is the same data and is not used).
 *
 * Only the open tab's thumbnails mount; they load lazily at a fixed 16:10, so
 * nothing shifts. Full-size images load only once a wallpaper is picked.
 */
/** Thumbnails per category, at most. */
const MAX_TILES = 8;

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function WallpapersSection(_props: { gallery?: Gallery }) {
  const gallery = useGallery();
  const tabs = CATEGORIES.filter((t) => t.scene || visible(gallery[t.id]).length);
  const [tab, setTab] = useState<WallpaperCategory>(tabs[0]?.id ?? "abstract");
  const base = useId();
  const tabRefs = useRef(new Map<WallpaperCategory, HTMLButtonElement>());
  const tabId = (t: WallpaperCategory) => `${base}-tab-${t}`;
  const panelId = `${base}-panel`;

  const pick = (t: WallpaperCategory, focus = false) => {
    setTab(t);
    const el = tabRefs.current.get(t);
    if (focus) el?.focus();
    // Keep the picked tab in view in the phone's scrolling row (a click, so a layout read is fine).
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const onKey = (e: KeyboardEvent, i: number) => {
    const n = tabs.length;
    const to = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    pick(tabs[to].id, true);
  };

  const sceneTab = tabs.find((t) => t.id === tab)?.scene ? SCENE_BY_ID[tab as Scene["id"]] : null;
  // Up to eight per category, the Scene's own tile included: two rows at most on desktop.
  const items = visible(gallery[tab]).slice(0, MAX_TILES - (sceneTab ? 1 : 0));

  return (
    <section id="wallpapers" aria-labelledby={`${base}-title`} className={SECTION}>
      <SectionHeader
        id={`${base}-title`}
        title="Try on a wallpaper."
        sub="Pick one and it goes on the desktop at the top of this page, under the real glass. Each Scene keeps its own, so Focus never looks like Game."
      />

      <div role="tablist" aria-label="Wallpaper categories" className="wp-tabs -mx-[var(--site-pad)] flex gap-1.5 overflow-x-auto px-[var(--site-pad)] pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        {tabs.map((t, i) => {
          const on = t.id === tab;
          const scene = t.scene ? SCENE_BY_ID[t.id as Scene["id"]] : null;
          const first = t.scene && !tabs[i - 1]?.scene;
          return (
            <span key={t.id} className="flex shrink-0 items-center gap-1.5">
              {first && <span className="mx-1.5 h-5 w-px bg-[var(--page-line)]" aria-hidden />}
              <button
                ref={(el) => {
                  if (el) tabRefs.current.set(t.id, el);
                  else tabRefs.current.delete(t.id);
                }}
                id={tabId(t.id)}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls={panelId}
                tabIndex={on ? 0 : -1}
                onClick={() => pick(t.id)}
                onKeyDown={(e) => onKey(e, i)}
                className={`wp-tab flex h-9 items-center gap-2 whitespace-nowrap rounded-[8px] px-3.5 text-[13.5px] font-semibold ${on ? "is-on" : ""}`}
              >
                {scene && <span className="wp-dot h-2 w-2 rounded-full" style={{ background: scene.accent }} aria-hidden />}
                {t.label}
              </button>
            </span>
          );
        })}
      </div>

      <Status />

      <div id={panelId} role="tabpanel" aria-labelledby={tabId(tab)} tabIndex={-1}>
        {/* Small 16:10 thumbnails: two across on phones, three on tablets, four on desktop. */}
        <ul key={tab} className="wp-grid grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 md:gap-x-4 lg:grid-cols-4 lg:gap-y-5">
          {sceneTab && <SceneTile scene={sceneTab} />}
          {items.map((it) => (
            <Tile key={it.id} item={it} />
          ))}
        </ul>
      </div>

      <LiveRow />

      <div className="mt-10 flex max-w-[62ch] items-start gap-3 md:mt-12">
        <span className="mt-[3px] flex shrink-0 gap-1 text-[var(--page-ink-2)]" aria-hidden>
          <FolderOpen20Regular />
          <Video20Regular />
        </span>
        <p className="text-[14.5px] leading-[22px] text-[var(--page-ink-2)]">
          <strong className="font-semibold text-[var(--page-ink)]">Use your own folder or video.</strong> In the app, any Scene&rsquo;s wallpaper can be a folder of your images or a video.
        </p>
      </div>
    </section>
  );
}

/** What's on the desktop now for the Scene on screen, with a way to see it and a way back. A fixed height, so the grid never moves. */
function Status() {
  const { scene } = useScene();
  const custom = useScenePick(scene.id);
  const where = scene.id === "desktop" ? "on the desktop" : `on the ${scene.name} Scene`;
  return (
    <div className="mb-4 mt-4 flex min-h-[76px] flex-col items-start justify-center gap-2 md:mb-5 md:min-h-[44px] md:flex-row md:items-center md:justify-between">
      <p className="text-[14px] leading-[20px] text-[var(--page-ink-2)]" aria-live="polite">
        {!custom && (
          <>
            On the desktop: <span className="font-semibold text-[var(--page-ink)]">{scene.id === "desktop" ? "the default wallpaper" : `the ${scene.name} Scene's wallpaper`}</span>. Pick one to try it.
          </>
        )}
        {custom && !custom.ready && (
          <>
            Putting <span className="font-semibold text-[var(--page-ink)]">{custom.name}</span> {where}&hellip;
          </>
        )}
        {custom?.ready && (
          <>
            <span className="font-semibold text-[var(--page-ink)]">{custom.name}</span> is {where}.
          </>
        )}
      </p>
      {custom && (
        <div className="flex gap-2">
          <button type="button" onClick={() => scrollToY(0)} className="flex h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3 text-[13px] font-semibold text-[var(--accent-ink)]">
            <ArrowUp16Regular aria-hidden />
            {/* Short on phones, so both actions fit on one row and the grid below never moves. */}
            <span className="md:hidden">See it</span>
            <span className="max-md:hidden">See it on the desktop</span>
          </button>
          <button type="button" onClick={() => resetWallpaper(scene.id)} className="btn-page-ghost flex h-9 items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-semibold">
            <ArrowCounterclockwise16Regular aria-hidden />
            {scene.id === "desktop" ? "Use the default wallpaper" : "Use the Scene’s wallpaper"}
          </button>
        </div>
      )}
    </div>
  );
}

function Tile({ item }: { item: Wallpaper }) {
  const { scene, setScene } = useScene();
  const custom = useScenePick(scene.id);
  const on = custom?.id === item.id;
  const loading = on && !custom?.ready;
  return (
    <li className="min-w-0">
      <button
        type="button"
        aria-pressed={on}
        aria-label={`${item.name}: use as the desktop wallpaper`}
        onClick={() => {
          pickWallpaper(scene.id, item);
          // A user choice for this Scene: also holds the phones-only Scene loop for a while.
          setScene(scene.id);
        }}
        className="wp-tile group relative block w-full overflow-hidden rounded-[12px]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- static 480x300 thumbnails, lazy and async; the image optimiser adds nothing here */}
        <img
          src={item.thumb}
          alt=""
          width={480}
          height={300}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="block aspect-[16/10] h-auto w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-[1.04]"
        />
        <TileBadge on={on} loading={loading} />
      </button>
      <p className="mt-2 truncate text-[13.5px] font-medium text-[var(--page-ink)]">{item.name}</p>
    </li>
  );
}

function TileBadge({ on, loading }: { on: boolean; loading: boolean }) {
  if (!on) return null;
  return (
    <span className="wp-badge absolute left-2 top-2 flex h-6 items-center gap-1 rounded-[8px] px-2 text-[11.5px] font-semibold">
      {loading ? "Loading" : <><Checkmark12Filled aria-hidden /> On the desktop</>}
    </span>
  );
}

/** A Scene's tab starts with the Scene itself: picking it switches the whole page to that Scene, with its own wallpaper. */
function SceneTile({ scene: s }: { scene: Scene }) {
  const { scene, setScene } = useScene();
  const custom = useScenePick(s.id);
  const on = !custom && scene.id === s.id;
  return (
    <li className="min-w-0">
      <button
        type="button"
        aria-pressed={on}
        aria-label={`The ${s.name} Scene's own wallpaper: switch to the ${s.name} Scene`}
        onClick={() => {
          // Its own wallpaper: clears that Scene's pick, if it has one.
          resetWallpaper(s.id);
          setScene(s.id);
        }}
        className="wp-tile group relative block aspect-[16/10] w-full overflow-hidden rounded-[12px]"
      >
        <span className="absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-[1.04]" style={{ background: wallpaperCss(s) }} aria-hidden />
        <span className="absolute bottom-2 left-2 flex items-center gap-1" aria-hidden>
          <kbd className={`scene-kbd ${s.ink === "light" ? "is-dark" : ""}`}>Alt</kbd>
          <kbd className={`scene-kbd ${s.ink === "light" ? "is-dark" : ""}`}>{s.key}</kbd>
        </span>
        <TileBadge on={on} loading={false} />
      </button>
      <p className="mt-2 truncate text-[13.5px] font-medium text-[var(--page-ink)]">
        The {s.name} Scene <span className="font-normal text-[var(--page-ink-3)]">&middot; its own</span>
      </p>
    </li>
  );
}
