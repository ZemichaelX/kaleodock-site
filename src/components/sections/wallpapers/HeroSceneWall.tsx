"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { preload } from "react-dom";
import type { Scene } from "@/lib/scenes";
import { useIsActiveScene, useScene } from "@/lib/state";
import { avifFailed, clientHeroSrc, isAvif, toFallback, heroFallback, heroPreloads, heroPreloadsPaired, heroSources, heroSourcesPaired, noteHeroShown, pairOf, subscribeViewport, wallBlur, wallColor, type WallId } from "@/lib/wallImages";
import { NIGHT_DESKTOP_WALL, ownWall, useSystemDark } from "@/lib/customWallpaper";
import { NIGHT_FOLLOWS_SYSTEM } from "@/lib/nightPair";
import { fadingLayers, paintedSceneStore, settleInk } from "@/lib/wallInk";
import { cssCrossfadeFill, scrimPeak } from "@/lib/glass/cssXfade";

/**
 * Round 17: the Scene's own wallpaper on the hero desktop, as an image (the owner's pack,
 * public/wallpapers, lib/wallImages.ts). With WebGL the canvas above draws the same file
 * (engine.setWallpapers, lib/heroWalls.ts) and refracts it; this is what shows before the
 * canvas, under CSS glass and with ?nogl=1.
 *
 * - First paint: a <picture> with the viewport's crop (AVIF, then WebP; srcset 390 to
 *   3840 by crop), preloaded with fetchpriority high (only the band that matches is
 *   fetched), shown at once (no fade), over its blurred placeholder and average colour.
 *   Its currentSrc is the file the engine and every later render use: one download.
 * - A Scene switch: the new Scene's file (decoded ahead at idle, heroWalls.ts) fades in
 *   over the last one (300ms, 200ms reduced; .wall-in), as the CSS wallpaper did.
 */
export function HeroSceneWall() {
  const { scene } = useScene();
  // Two layers at most, keyed by Scene: the last one under, the new one fading in over it.
  // A layer that stays (the last Scene) keeps its element and its decoded image: nothing
  // remounts under the fade. The first paint's <picture> stays while its layer does.
  // Round 24b: a change of tone (light to dark or back) fades in 250 ms instead of 300.
  const dark = useSystemDark();
  const [s, setS] = useState({ cur: scene, layers: [{ scene, anim: false, quick: false, back: false }], first: scene.id as string | null });
  // Round 25d: only the Scene switched to last is painted. React's state commits a switch late
  // (a transition, after the switch frame), so it can land on a Scene already left: the phones'
  // loop moved on, a key came right after it. Its layer faded in whole while the ink, which
  // follows the latest switch only (lib/wallInk.ts), stayed on the Scene before (Night's light
  // ink on Create's pale wallpaper, 1.4:1). The layers wait for the Scene that is current.
  const current = useIsActiveScene(scene.id);
  if (s.cur !== scene && current) {
    // KD-585: the layer kept under the new one is the picture on screen: the last Scene's, unless
    // its fade never started (its file not there yet when this switch came), then the one it was
    // fading in over. Kept as the last Scene's, it showed whole at once (CSS glass, Desktop at
    // night, 1 then 2 with Focus's file late): Focus's pale placeholder, then its picture, under
    // the Desktop's light ink, 1.22:1, until Game's fade.
    const top = s.layers.find((l) => l.scene.id === s.cur.id);
    const under = !top?.anim || fadingLayers.has(s.cur.id) ? s.cur : s.layers[0].scene;
    const quick = toneOf(under, dark) !== toneOf(scene, dark);
    // Back to the Scene still under (its replacement never showed): it stays as it is.
    // It is shown whole as this switch's picture (back): lib/wallInk.ts reads it as painted.
    const layers = under.id === scene.id ? [{ scene, anim: false, quick: false, back: true }] : [{ scene: under, anim: false, quick: false, back: false }, { scene, anim: true, quick, back: false }];
    setS({ cur: scene, layers, first: s.first && layers.some((l) => l.scene.id === s.first) ? s.first : null });
  }
  return (
    <>
      {s.layers.map((l) => (
        <Layer key={l.scene.id} scene={l.scene} className={l.anim ? `wall-in ${l.quick ? "is-quick" : ""}` : ""} first={l.scene.id === s.first} back={l.back} />
      ))}
    </>
  );
}

/** The tone of a Scene's own wallpaper on screen (the Desktop's night pair on a dark system). */
const toneOf = (scene: Scene, dark: boolean) => (scene.id === "desktop" && dark ? "dark" : scene.wallTone);

const IMG = "pointer-events-none absolute inset-0 h-full w-full select-none object-cover";

/**
 * A wallpaper's hero crops as a <picture> for first paint: preloaded (only the band that
 * matches the screen is fetched: the preloads' media never overlap), fetchpriority high,
 * AVIF then WebP per band. Notes the file it chose (noteHeroShown) for everything after.
 */
export function HeroPicture({ id, dark, className, style, crop, booted = false }: { id: WallId; dark?: WallId; className?: string; style?: CSSProperties; crop?: "hero"; booted?: boolean }) {
  // Round 17: with a dark pair (the Desktop's night pair), a dark system gets it on first paint.
  // First paint (24 Dec): `booted`, the home hero's own: the head script (heroBoot.ts) preloads it,
  // or a visitor's pick instead, and the <img> is lazy, so hidden behind a pick it is never fetched.
  if (!booted) for (const p of dark ? heroPreloadsPaired(id, dark) : heroPreloads(id)) preload(p.href, { as: "image", type: "image/avif", fetchPriority: "high", imageSrcSet: p.imageSrcSet, imageSizes: p.imageSizes, media: p.media });
  const note = (src: string) => noteHeroShown(dark ? pairOf(src, id, dark) : id, src);
  return (
    <picture>
      {(dark ? heroSourcesPaired(id, dark) : heroSources(id)).map((s) => (
        <source key={`${s.media}|${s.type}`} media={s.media} type={s.type} srcSet={s.srcSet} sizes={s.sizes} />
      ))}
      <img
        src={heroFallback(id)}
        alt=""
        fetchPriority="high"
        loading={booted ? "lazy" : undefined}
        decoding="async"
        draggable={false}
        className={className}
        style={style}
        data-crop={crop}
        ref={(el) => {
          if (el?.complete && el.naturalWidth) note(el.currentSrc);
        }}
        onLoad={(e) => note(e.currentTarget.currentSrc)}
      />
    </picture>
  );
}

/** Files a layer has already waited on decoding (#31): a layer of one of them starts its fade at once. */
const decodedSrc = new Set<string>();

function Layer({ scene, className = "", first = false, back = false }: { scene: Scene; className?: string; first?: boolean; back?: boolean }) {
  // The Desktop's own follows the system's dark mode (Four petals at night); the first
  // paint's <picture> carries both, so it needs no script for that.
  const dark = useSystemDark();
  const id = (first ? scene.image : ownWall(scene.id, dark)) as WallId;
  const pair = NIGHT_FOLLOWS_SYSTEM && scene.id === "desktop" ? NIGHT_DESKTOP_WALL : undefined;
  const src = useSyncExternalStore(subscribeViewport, () => clientHeroSrc(id), () => null);
  const bg: CSSProperties = { background: `url("${wallBlur(id)}") center / cover no-repeat, ${wallColor(id)}` };
  const fading = className.includes("wall-in");
  const quick = className.includes("is-quick");
  const box = useRef<HTMLDivElement>(null);
  // KD-597: a switch back to the Scene still under (its replacement never showed) keeps this layer
  // as it is, whole. Registered as a fade that is already over (1 ms, read as "now" by
  // lib/wallInk.ts), so the switch's ink and the canvas's first showing don't wait for a fade
  // that never comes (they waited for good once the safety net no longer wrote on giving up).
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !back) return;
    const anim = el.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 1 });
    fadingLayers.set(scene.id, { el, anim, quick: false, at: performance.now() });
    settleInk(scene.id);
    return () => {
      anim.cancel();
      if (fadingLayers.get(scene.id)?.el === el) fadingLayers.delete(scene.id);
    };
  }, [back, scene.id]);
  // Round 24b: the fade in, started here (a main-thread animation of a registered number, so the
  // wallpaper moves in the same frames as the text) and handed to lib/wallInk.ts, which follows
  // its clock to change the ink. Started from script so nothing has to ask the page for it
  // (getAnimations() flushed the switch frame's style).
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !fading) return;
    const reduced = !!el.closest(".experience[data-reduced]") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    // #31 (2026-12-22): with reduced motion a change of tone is a cut (1 ms, as good as at once):
    // its 200 ms fade passed through mid-grey with no scrim to hold the ink, and the ink, which
    // follows this layer's clock (lib/wallInk.ts), changes in the same frame. Same-tone fades keep 200 ms.
    const ms = reduced ? (quick ? 1 : 200) : quick ? 250 : 300;
    if (reduced && quick) {
      // The cut lands with the ink: the layer stays hidden until the ink is written (wallInk calls
      // paintedSceneStore's listeners right after its writes, in the same task), so both are in one
      // frame. A 1 ms fade registers it, which the ink takes as its moment now. A later switch
      // that supersedes this one replaces the layer; the 300 ms net only covers a stalled one.
      el.style.setProperty("--wall-o", "0");
      const anim = el.animate([{ "--wall-o": 0 }, { "--wall-o": 0 }] as Keyframe[], { duration: 1 });
      fadingLayers.set(scene.id, { el, anim, quick: false, at: performance.now() });
      const show = () => {
        el.style.removeProperty("--wall-o");
        // #31 (CI on 370a1be, scenes-reduced 1440 dark, the first switch): the 1 ms hold below
        // was still running in the ink's frame (its start time resolves on the next frame), so the
        // layer stayed at 0 for a frame under the new ink: Focus's dark text on Desktop. It goes
        // with the ink; the ink has already read it (a cut is "now", lib/wallInk.ts).
        anim.cancel();
        off();
        window.clearTimeout(net);
      };
      const off = paintedSceneStore.subscribe(() => void (paintedSceneStore.get() === scene.id && show()));
      const net = window.setTimeout(show, 300);
      return () => {
        off();
        window.clearTimeout(net);
        anim.cancel();
        if (fadingLayers.get(scene.id)?.el === el) fadingLayers.delete(scene.id);
      };
    }
    const ease: [number, number, number, number] = quick && !reduced ? [0.45, 0, 0.55, 1] : [0.2, 0.8, 0.2, 1];
    // #31 (2026-12-22): the fade starts once this layer's image is decoded, never in the frame
    // that decodes it. That frame took hundreds of ms on a Scene's first switch (the idle
    // predecode, heroWalls.ts, holds another Image of the file, which may not have run yet or may
    // be dropped from the decoded cache), so the fade jumped and the switch hitched. Until then
    // the layer stays at 0 and the old wallpaper shows; the ink and the scrim start with the
    // fade (lib/wallInk.ts watches fadingLayers; cssCrossfadeFill is called here).
    let anim: Animation | null = null;
    let live = true;
    el.style.setProperty("--wall-o", "0");
    const start = () => {
      if (!live || anim) return;
      el.style.removeProperty("--wall-o");
      anim = el.animate([{ "--wall-o": 0 }, { "--wall-o": 1 }] as Keyframe[], {
        duration: ms,
        easing: `cubic-bezier(${ease.join(", ")})`,
        fill: "both",
      });
      // Round 25c: the CSS glass's mid-crossfade fill, on the same clock (lib/glass/cssXfade.ts).
      cssCrossfadeFill(ms, ease, scrimPeak(quick, reduced));
      fadingLayers.set(scene.id, { el, anim, quick: quick && !reduced, at: performance.now() });
      // The fallback: once the fade has ended its wallpaper is whole, and so is its ink (wallInk.ts).
      anim.finished.then(() => settleInk(scene.id), () => {});
    };
    const img = el.querySelector("img");
    if (img?.complete && img.naturalWidth && decodedSrc.has(img.currentSrc)) start();
    else {
      // A decode that fails (a broken file) still shows what there is, at once.
      const go = () => void requestAnimationFrame(start);
      const wait = () => (img ? img.decode().then(() => decodedSrc.add(img.currentSrc), () => {}) : Promise.resolve());
      if (img && !img.complete) img.addEventListener("load", () => void wait().then(go), { once: true });
      else void wait().then(go);
      if (img) img.addEventListener("error", go, { once: true });
    }
    return () => {
      live = false;
      // Shown whole without its fade (superseded before its image was decoded, or the fade cut
      // short): its ink, if still pending, goes with it.
      const cut = !anim || anim.playState !== "finished";
      anim?.cancel();
      el.style.removeProperty("--wall-o");
      // KD-585: only a layer that stays on the page (shown whole); a layer dropped before its fade
      // started is gone, and its ink must not come. Asked once the commit is done: during it the
      // removed element is still connected.
      if (cut) queueMicrotask(() => el.isConnected && settleInk(scene.id));
      if (fadingLayers.get(scene.id)?.el === el) fadingLayers.delete(scene.id);
    };
  }, [fading, quick, scene.id]);
  if (first) {
    // The placeholder under the first paint follows the pair too (globals.css, .wall-pair).
    const style = pair ? ({ ...bg, "--pair-bg": `url("${wallBlur(pair)}") center / cover no-repeat, ${wallColor(pair)}` } as CSSProperties) : bg;
    // Round 34: the first paint's layer fades in too when its Scene comes back (Focus, then
    // Desktop again): without the ref its fade never started or registered, so the ink, which
    // follows that fade (lib/wallInk.ts), stayed on Focus's dark text over the night pair until
    // the safety net, about 12 s later.
    return (
      <div ref={box} className={`wall-first absolute inset-0 ${pair ? "wall-pair" : ""} ${className}`} style={style} aria-hidden>
        <HeroPicture id={id} dark={pair} className={IMG} booted />
      </div>
    );
  }
  return (
    <div ref={box} className={`absolute inset-0 ${className}`} style={bg} aria-hidden>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element -- decoded ahead at idle (heroWalls.ts); the same file the engine draws
        <img
          src={src}
          alt=""
          decoding="async"
          draggable={false}
          className={IMG}
          onError={(e) => {
            const el = e.currentTarget;
            if (!isAvif(el.src)) return;
            avifFailed();
            el.src = toFallback(el.src);
          }}
        />
      )}
    </div>
  );
}
