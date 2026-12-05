"use client";

import { ArrowRight16Regular, Checkmark12Filled } from "@fluentui/react-icons";
import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { useGallery } from "@/components/sections/wallpapers/WallpaperProvider";
import { pickWallpaper, requestPickerOpen, useScenePick, warmWallpaper } from "@/lib/customWallpaper";
import type { SceneId } from "@/lib/scenes";
import { useScene, useSceneFlags } from "@/lib/state";
import { CATEGORIES, GENERIC_CATEGORIES, findWallpaper, visible, type Gallery, type Wallpaper, type WallpaperCategory } from "@/lib/wallpapers";

/**
 * Wallpapers on the home page: a teaser for /wallpapers. One row of six
 * thumbnails; clicking one puts it on the hero desktop for the Scene on screen
 * (the store crossfades it, and each Scene keeps its own pick, shared with the
 * dock's picker and /wallpapers through lib/customWallpaper.ts).
 *
 * The six: the Scene on screen's own set first, then one from each kind. The
 * current pick is always among them: when it isn't already, it takes the last
 * place, and keeps it while that Scene is on screen (so picking another
 * thumbnail never swaps a tile under the pointer).
 *
 * One row at every width: six columns from md up, a swipe row with snap below
 * (the next thumbnail peeks in). Thumbnails load lazily at a fixed 16:10.
 */
const COUNT = 6;
/** The kinds, in the order the mix takes them. */
const MIX: WallpaperCategory[] = ["nature", "abstract", "space", "glass", "minimal", "cities"];

function teaserItems(gallery: Gallery, scene: SceneId, extraId: string | null): Wallpaper[] {
  const own = scene === "desktop" ? [] : visible(gallery[scene as WallpaperCategory]);
  const mix = MIX.map((c) => visible(gallery[c])[0]).filter((w): w is Wallpaper => !!w);
  const out: Wallpaper[] = [];
  for (const w of [...own, ...mix, ...GENERIC_CATEGORIES.flatMap((c) => visible(gallery[c.id]))]) {
    if (out.length >= COUNT) break;
    if (!out.some((x) => x.id === w.id)) out.push(w);
  }
  if (extraId && !out.some((w) => w.id === extraId)) {
    const p = findWallpaper(gallery, extraId);
    if (p) out[Math.min(out.length, COUNT) - 1] = p;
  }
  return out;
}

export function WallpapersSection() {
  const gallery = useGallery();
  // The Scene on screen (after the switch's transition, like the hero's wallpaper).
  const { scene } = useScene();
  const { setScene } = useSceneFlags();
  const pick = useScenePick(scene.id);
  // A pick from outside the six (the dock's picker, /wallpapers) joins the row for this Scene.
  const [extra, setExtra] = useState<{ scene: SceneId; id: string } | null>(null);
  const plain = useMemo(() => teaserItems(gallery, scene.id, null), [gallery, scene.id]);
  if (pick && !plain.some((w) => w.id === pick.id) && (extra?.scene !== scene.id || extra.id !== pick.id)) setExtra({ scene: scene.id, id: pick.id });
  const extraId = extra?.scene === scene.id ? extra.id : null;
  const items = useMemo(() => (extraId ? teaserItems(gallery, scene.id, extraId) : plain), [gallery, scene.id, extraId, plain]);
  const total = useMemo(() => CATEGORIES.reduce((n, c) => n + visible(gallery[c.id]).length, 0), [gallery]);
  const base = useId();
  const where = scene.id === "desktop" ? "your desktop" : `the ${scene.name} Scene`;

  return (
    <section id="wallpapers" aria-labelledby={`${base}-title`} className={SECTION}>
      <SectionHeader id={`${base}-title`} title="Try on a wallpaper." sub="Pick one and the page takes you up to the desktop, wearing it. Each Scene keeps its own." />

      <ul
        aria-label={`Wallpapers for ${where}`}
        className="wpt-row -mx-[var(--site-pad)] flex snap-x snap-mandatory scroll-px-[var(--site-pad)] gap-3 overflow-x-auto px-[var(--site-pad)] md:mx-0 md:grid md:snap-none md:grid-cols-6 md:overflow-visible md:px-0 lg:gap-4"
      >
        {items.map((w) => {
          const on = pick?.id === w.id;
          return (
            <li key={w.id} className="w-[62%] min-w-0 shrink-0 snap-start sm:w-[38%] md:w-auto md:shrink">
              <button
                type="button"
                aria-pressed={on}
                aria-label={`${w.name}: use on ${where}`}
                onPointerEnter={() => warmWallpaper(w.full)}
                onFocus={() => warmWallpaper(w.full)}
                onClick={() => {
                  pickWallpaper(scene.id, w);
                  // A user choice for this Scene: also holds the phones-only Scene loop for a while.
                  setScene(scene.id);
                  // Round 10: up to the hero, where it now shows, with the dock's picker open on it.
                  requestPickerOpen({ scene: scene.id, id: w.id });
                }}
                className="wp-tile group relative block w-full overflow-hidden rounded-[12px]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- static 480x300 thumbnails, lazy and async; the image optimiser adds nothing here */}
                <img
                  src={w.thumb}
                  alt=""
                  width={480}
                  height={300}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="wpt-img block aspect-[16/10] h-auto w-full object-cover"
                />
                {on && (
                  <span className="wp-badge absolute left-2 top-2 flex h-6 items-center gap-1 rounded-[8px] px-2 text-[11.5px] font-semibold">
                    <Checkmark12Filled aria-hidden />
                    On the desktop
                  </span>
                )}
              </button>
              <p className="mt-2 text-[13.5px] font-medium leading-[18px] text-[var(--page-ink)]">{w.name}</p>
            </li>
          );
        })}
      </ul>

      <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 md:mt-10">
        <Link
          href={scene.id === "desktop" ? "/wallpapers" : `/wallpapers?for=${scene.id}`}
          className="btn-page-ghost inline-flex h-11 items-center gap-2 rounded-[12px] px-4 text-[14px] font-semibold"
        >
          See all wallpapers
          <ArrowRight16Regular aria-hidden />
        </Link>
        <p className="text-[14px] leading-[20px] text-[var(--page-ink-2)]">
          {total} wallpapers in {CATEGORIES.filter((c) => visible(gallery[c.id]).length).length} sets, with a set for each Scene. Live wallpapers are coming soon.
        </p>
      </div>
    </section>
  );
}
