"use client";

import { ArrowRight16Regular, Checkmark16Regular } from "@fluentui/react-icons";
import Link from "next/link";
import { useId, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { SECTION_LIGHT, SectionHeader } from "@/components/sections/SectionHeader";
import { useGallery } from "@/components/sections/wallpapers/WallpaperProvider";
import { ownWall, pickWallpaper, requestPickerOpen, resetWallpaper, useScenePick, useSystemDark, wallpaperSrc, warmWallpaper } from "@/lib/customWallpaper";
import { thumbSrc, type WallId } from "@/lib/wallImages";
import { ThumbImg } from "@/components/sections/wallpapers/ThumbImg";
import { SCENE_BY_ID, wallpaperCss, type Scene, type SceneId } from "@/lib/scenes";
import { sectionAccentVars } from "@/lib/sectionWalls";
import { useScene, useSceneFlags } from "@/lib/state";
import { CATEGORIES, GENERIC_CATEGORIES, findWallpaper, visible, type Gallery, type Wallpaper, type WallpaperCategory } from "@/lib/wallpapers";

/**
 * Try on a wallpaper (round 14, Figma 125:996 / 128:1523): a teaser for
 * /wallpapers. Clicking a tile puts it on the hero desktop for the Scene on
 * screen (the store crossfades it, and each Scene keeps its own pick, shared
 * with the dock's picker and /wallpapers through lib/customWallpaper.ts).
 *
 * Eight tiles, four to a row (six on phones, two to a row):
 * - first, the Scene's own wallpaper (Four petals on the desktop); picking
 *   it takes the Scene back to its own;
 * - then one from each kind (Nature, Abstract, Glass, Cities, Space, Minimal,
 *   and any set added after them, such as the Windows classics);
 * - the current pick takes the last place when it isn't already shown, and
 *   keeps it while that Scene is on screen (so picking another tile never
 *   swaps a tile under the pointer).
 * Thumbnails load lazily at 16:10.
 */
const COUNT = 8;
/** The kinds, in the order Figma shows them; any generic set not named here follows. */
const MIX: WallpaperCategory[] = ["nature", "abstract", "glass", "cities", "space", "minimal"];
/** The one Figma shows for a kind, where it isn't the set's first. */
const FEATURED: Partial<Record<WallpaperCategory, string>> = { minimal: "minimal/05" };
/** Hidden on phones, in this order, so six show there (Figma 128:1523 leaves out Nature and Minimal). */
const PHONE_DROP = ["nature", "minimal", "space", "cities"];

const NUMBER = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

function featured(gallery: Gallery, c: WallpaperCategory): Wallpaper | undefined {
  const set = visible(gallery[c]);
  return set.find((w) => w.id === FEATURED[c]) ?? set[0];
}

function teaserItems(gallery: Gallery, scene: SceneId, extraId: string | null): Wallpaper[] {
  const kinds = [...MIX, ...GENERIC_CATEGORIES.map((c) => c.id).filter((c) => !MIX.includes(c))];
  const mix = kinds.map((c) => featured(gallery, c)).filter((w): w is Wallpaper => !!w);
  // Then the Scene's own set (or, on the desktop, the Scene sets), so the row is always full.
  const scenes = scene === "desktop" ? CATEGORIES.filter((c) => c.scene).map((c) => visible(gallery[c.id])[1] ?? visible(gallery[c.id])[0]) : visible(gallery[scene as WallpaperCategory]);
  // Round 17: a Scene's set is its own wallpaper (the first tile already); the Desktop set fills the row.
  const own = SCENE_BY_ID[scene].image;
  const out: Wallpaper[] = [];
  for (const w of [...mix, ...scenes, ...visible(gallery.desktop)]) {
    if (out.length >= COUNT - 1) break;
    if (!w || (w.wall && w.wall === own)) continue;
    if (!out.some((x) => x.id === w.id)) out.push(w);
  }
  if (extraId && !out.some((w) => w.id === extraId)) {
    const p = findWallpaper(gallery, extraId);
    if (p) out[Math.min(out.length, COUNT - 1) - 1] = p;
  }
  return out;
}

/** Which tiles phones leave out: two kinds from PHONE_DROP, never the one in use. */
function phoneHidden(items: Wallpaper[], onId: string | null): Set<string> {
  const out = new Set<string>();
  for (const c of PHONE_DROP) {
    if (out.size >= 2) break;
    const w = items.find((x) => x.category === c && x.id !== onId);
    if (w) out.add(w.id);
  }
  return out;
}

/** "abstract, glass, nature, cities, space and minimal" */
function kindList(gallery: Gallery) {
  const names = GENERIC_CATEGORIES.filter((c) => visible(gallery[c.id]).length).map((c) => c.label.toLowerCase().replace(/\bwindows\b/, "Windows"));
  return { count: names.length, text: names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : (names[0] ?? "") };
}

function Tile({
  label,
  tag,
  on,
  where,
  phoneHide,
  onPick,
  onWarm,
  children,
}: {
  label: string;
  tag: string;
  on: boolean;
  where: string;
  phoneHide?: boolean;
  onPick: () => void;
  onWarm?: () => void;
  children: ReactNode;
}) {
  return (
    <li className={`min-w-0 ${phoneHide ? "max-md:hidden" : ""}`}>
      <button
        type="button"
        aria-pressed={on}
        aria-label={`${label}: use on ${where}`}
        onPointerEnter={onWarm}
        onFocus={onWarm}
        onClick={onPick}
        className="lw-wp-tile group relative block aspect-[308/193] w-full overflow-hidden rounded-[14px] md:rounded-[16px]"
        data-on={on || undefined}
      >
        {children}
        {on && (
          <span className="lw-wp-badge t-label absolute left-[9.5px] top-[9.5px] flex items-center gap-1.5 rounded-[8px] py-1 pl-2 pr-2.5 max-md:hidden">
            <Checkmark16Regular aria-hidden />
            In use
          </span>
        )}
      </button>
      <p className="mt-2 flex flex-col items-start md:mt-2.5 md:flex-row md:items-center md:justify-between md:gap-3" aria-hidden>
        <span className="t-title truncate tracking-[-0.005em] text-[var(--page-ink)]">{label}</span>
        <span className="lw-wp-tag shrink-0 text-[11px] font-medium leading-[14px] tracking-[0.01em] text-[var(--page-ink-2)] md:text-[12px] md:leading-[16px] md:tracking-normal">{tag}</span>
      </p>
    </li>
  );
}

/** The Scene's own wallpaper's name (round 17: Four petals on the desktop, Sage stones on Focus). */
function ownName(gallery: Gallery, scene: Scene, wall = scene.image) {
  for (const c of CATEGORIES) {
    const w = visible(gallery[c.id]).find((x) => x.wall && x.wall === wall);
    if (w) return w.name;
  }
  return "Scene default";
}

/** The Scene's own wallpaper as a tile: its thumbnail (Four petals on the desktop). */
function OwnThumb({ scene, wall }: { scene: Scene; wall?: WallId }) {
  // Round 17: the Desktop's night pair on a dark system shows as its thumbnail.
  if (wall && wall !== scene.image) return <span aria-hidden className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${thumbSrc(wall)}")` }} />;
  return <span aria-hidden className="absolute inset-0" style={{ background: wallpaperCss(scene) }} />;
}

const CATEGORY_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label])) as Record<WallpaperCategory, string>;

export function WallpapersSection() {
  const gallery = useGallery();
  // The Scene on screen (after the switch's transition, like the hero's wallpaper).
  const { scene } = useScene();
  const { setScene } = useSceneFlags();
  const pick = useScenePick(scene.id);
  // The Scene's own: on a dark system the Desktop's is Four petals at night (round 17).
  const own = ownWall(scene.id, useSystemDark());
  // A pick from outside the row (the dock's picker, /wallpapers) joins it for this Scene.
  const [extra, setExtra] = useState<{ scene: SceneId; id: string } | null>(null);
  const plain = useMemo(() => teaserItems(gallery, scene.id, null), [gallery, scene.id]);
  if (pick && !plain.some((w) => w.id === pick.id) && (extra?.scene !== scene.id || extra.id !== pick.id)) setExtra({ scene: scene.id, id: pick.id });
  const extraId = extra?.scene === scene.id ? extra.id : null;
  const items = useMemo(() => (extraId ? teaserItems(gallery, scene.id, extraId) : plain), [gallery, scene.id, extraId, plain]);
  const hidden = useMemo(() => phoneHidden(items, pick?.id ?? null), [items, pick?.id]);
  const kinds = useMemo(() => kindList(gallery), [gallery]);
  const base = useId();
  const where = scene.id === "desktop" ? "your desktop" : `the ${scene.name} Scene`;
  const more = NUMBER[kinds.count] ?? String(kinds.count);
  const vars = useMemo(() => sectionAccentVars(scene, "wallpapers", "light"), [scene]);

  const go = (id: string) => {
    // A user choice for this Scene: also holds the phones-only Scene loop for a while.
    setScene(scene.id);
    // Round 10: up to the hero, where it now shows, with the dock's picker open on it.
    requestPickerOpen({ scene: scene.id, id });
  };

  return (
    <section id="wallpapers" aria-labelledby={`${base}-title`} className={`${SECTION_LIGHT} lw`} data-tone="light" style={vars as CSSProperties}>
      <SectionHeader
        id={`${base}-title`}
        className="!mb-8 md:!mb-12"
        title="Try on a wallpaper."
        sub={
          <>
            A set for every Scene, and {more} more to pick from<span className="max-md:hidden">: {kinds.text}</span>. Or point it at your own folder.
          </>
        }
      />

      <ul aria-label={`Wallpapers for ${where}`} className="grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-4 md:gap-y-7">
        <Tile
          label={ownName(gallery, scene, own)}
          tag={scene.id === "desktop" ? "Desktop" : scene.name}
          on={!pick}
          where={where}
          onPick={() => {
            resetWallpaper(scene.id);
            go("");
          }}
        >
          <OwnThumb scene={scene} wall={own} />
        </Tile>
        {items.map((w) => (
          <Tile
            key={w.id}
            label={w.name}
            tag={CATEGORY_LABEL[w.category] ?? ""}
            on={pick?.id === w.id}
            where={where}
            phoneHide={hidden.has(w.id)}
            onWarm={() => warmWallpaper(wallpaperSrc(w))}
            onPick={() => {
              pickWallpaper(scene.id, w);
              go(w.id);
            }}
          >
            <ThumbImg src={w.thumb} avif={w.thumbAvif} alt="" width={480} height={300} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          </Tile>
        ))}
      </ul>

      <div className="mt-8 flex flex-col gap-4 md:mt-12 md:flex-row md:items-center md:gap-4">
        <Link
          href={scene.id === "desktop" ? "/wallpapers" : `/wallpapers?for=${scene.id}`}
          className="lw-site-btn t-button inline-flex h-[52px] items-center justify-center gap-2 rounded-[14px] px-5 max-md:w-full"
        >
          <ArrowRight16Regular aria-hidden />
          See all wallpapers
        </Link>
        <p className="t-small max-w-[520px] text-[var(--page-ink-2)] max-md:hidden">
          Live wallpapers are coming later. They pause when a game runs, a window is maximised or you are on battery.
        </p>
      </div>
    </section>
  );
}
