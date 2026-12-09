"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { NIGHT_DESKTOP_WALL, prepareWallpaper, useHeroPick } from "@/lib/customWallpaper";
import { engine } from "@/lib/glass/engine";
import { useScene } from "@/lib/state";
import { measureSoon, prepareLegibility, sceneFallbackGrid, sceneWallSrc, setLegibilityWall, wallKey } from "@/lib/heroLegibility";
import { ALL_SCENES, DESKTOP, SCENES } from "@/lib/scenes";
import { heroCrop, subscribeViewport } from "@/lib/wallImages";

type Layer = { src: string; out?: boolean; instant?: boolean };

/** The crossfade between wallpapers, as in the engine. */
const FADE_MS = 400;

/**
 * The wallpaper picked for the Scene on screen, over the Scene's own CSS
 * wallpaper. This is what CSS glass and ?nogl=1 show; with WebGL the canvas
 * above it paints the same image (engine.setPick) and refracts it.
 *
 * A new pick fades in over the old one (400ms, opacity only, nothing moves);
 * going back to the Scene's own fades the pick out. With reduced motion the
 * swap is instant.
 *
 * It also marks the desktop with the wallpaper's tone (data-wall-ink), so text
 * on the glass stays readable: light ink on a dark wallpaper, dark on a light one.
 * And <html> with the tone behind the dock (data-wall-tone, data-wall-veil), for
 * the dock's ink and tint: the dock sits outside the desktop.
 */
export function HeroCustomWall() {
  const { scene, ink: sceneInk, reduced } = useScene();
  // The visitor's pick, else (round 17) the Desktop's night pair on a dark system.
  const pick = useHeroPick(scene.id);
  const ref = useRef<HTMLDivElement>(null);
  // Layers: the one showing, plus any still fading out under or over it.
  const [shown, setShown] = useState<string | null>(null);
  const [shownFor, setShownFor] = useState(scene.id);
  // The pick once decoded. While a new pick for the same Scene is still
  // decoding, the one already on screen stays (round 10): rapid picks never
  // flash the Scene's own wallpaper. Another Scene's pick never stays over this one.
  const cur = !pick ? null : pick.ready ? pick.src : shownFor === scene.id ? shown : null;

  // A pick restored from the last visit is decoded once its Scene is on screen.
  useEffect(() => {
    if (pick && !pick.ready) prepareWallpaper(pick.src);
  }, [pick]);

  const [layers, setLayers] = useState<Layer[]>([]);
  if (cur !== shown || shownFor !== scene.id) {
    setShown(cur);
    setShownFor(scene.id);
    setLayers((prev) => (cur ? [...prev.filter((l) => l.src !== cur && !l.out), { src: cur }] : prev.map((l) => ({ ...l, out: true }))));
  }
  useEffect(() => {
    if (layers.length < 2 && !layers.some((l) => l.out)) return;
    const t = window.setTimeout(() => setLayers((prev) => prev.filter((l) => !l.out && l.src === shown)), reduced ? 0 : FADE_MS + 40);
    return () => window.clearTimeout(t);
  }, [layers, shown, reduced]);

  // The pick counts as shown once it is on screen: on the WebGL canvas when that
  // draws the wallpaper (it covers this layer), else here once decoded. So the
  // text's tone changes with the wallpaper, not before it.
  // A fade running when the tab is hidden or shown again finishes at once: the
  // old wallpaper goes, the new one shows fully, nothing stays blended.
  useEffect(() => {
    const settle = () => setLayers((prev) => prev.filter((l) => !l.out).slice(-1).map((l) => ({ ...l, instant: true })));
    document.addEventListener("visibilitychange", settle);
    return () => document.removeEventListener("visibilitychange", settle);
  }, []);

  const glWall = useSyncExternalStore(
    (cb) => engine.subscribe(cb),
    () => (engine.effective === "webgl" ? engine.shownWall : null),
    () => null,
  );
  const shownPick = pick && (glWall === null ? pick.ready : glWall === `custom:${pick.src}`) ? pick : null;
  // The desktop (Island, widgets) follows the picked wallpaper's tone behind the Island.
  const topTone = shownPick?.topTone ?? shownPick?.tone;
  const ink = topTone ? (topTone === "dark" ? "light" : "dark") : null;
  // The top nav sits outside the desktop and keeps the Scene's ink; when the picked
  // wallpaper's tone is the opposite, its glass gets more opaque (data-wall-clash).
  const clash = !!ink && ink !== sceneInk;
  // The dock follows the tone behind it (the bottom centre strip): the pick's, or
  // the Scene's own wallpaper's. Round 9: data-wall-tone and data-wall-veil on <html>,
  // read by CSS only (globals.css, "Round 9 (tone)"), so nothing re-renders for it.
  const wallTone = shownPick?.tone ?? scene.wallTone;
  const veil = (shownPick ? shownPick.veil : scene.wallVeil) ?? "near";
  // How much tint the desktop's glass (the Island) needs over what's behind it.
  const topVeil = (shownPick ? shownPick.topVeil : scene.topVeil) ?? "near";

  useLayoutEffect(() => {
    const desk = ref.current?.parentElement;
    if (!desk) return;
    if (ink) desk.dataset.wallInk = ink;
    else delete desk.dataset.wallInk;
    if (desk.dataset.wallTopVeil !== topVeil) desk.dataset.wallTopVeil = topVeil;
    // The WebGL glass on the desktop (the Island) takes a tint for that ink and level too.
    engine.setDeskTint(ink, topVeil);
  }, [ink, topVeil]);
  useEffect(() => () => engine.setDeskTint(null, null), []);

  // Round 15 (hero legibility): every hero element reads the wallpaper on screen behind
  // its own box (heroLegibility.ts). The pick's thumbnail, or the Scene's own file.
  // Round 16 (performance): a layout effect, so a switch writes the lookup's result in the
  // same frame as the Scene change; nothing is measured or sampled here.
  // Round 17: a wallpaper from the owner's pack (a Scene's own, or one of them picked) is
  // keyed by the hero crop this screen shows; its grid was worked out from that file at
  // build time (wallLumaFine.ts). `crops` changes only when a resize changes the crop.
  const crops = useSyncExternalStore(subscribeViewport, () => `${heroCrop(DESKTOP.image!)}|${heroCrop(SCENES[0].image!)}`, () => "");
  useLayoutEffect(() => {
    if (!crops) return;
    setLegibilityWall(shownPick ? (shownPick.wall ? wallKey(shownPick.wall) : shownPick.thumb || shownPick.src) : sceneWallSrc(scene), shownPick ? null : sceneFallbackGrid(scene));
  }, [shownPick, scene, crops]);
  // Every Scene's wallpaper, worked out ahead at idle (grids loaded, results in the lookup).
  useEffect(() => {
    // The Desktop's night pair too: a dark system's Desktop reads the lookup like any Scene.
    if (crops) prepareLegibility([...ALL_SCENES.map((s) => ({ src: sceneWallSrc(s), fallback: sceneFallbackGrid(s) })), { src: wallKey(NIGHT_DESKTOP_WALL), fallback: null }]);
  }, [crops]);
  // Measured again when the desktop or one of the measured elements changes size.
  useEffect(() => {
    const desk = ref.current?.parentElement;
    if (!desk) return;
    const ro = new ResizeObserver(() => measureSoon());
    ro.observe(desk);
    for (const sel of [".isl", ".kdock", ".hi-text", ".hi-card", ".tray", ".hk-keys", ".scene-hint"]) desk.querySelectorAll(sel).forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-wall-clash", clash);
    return () => document.documentElement.removeAttribute("data-wall-clash");
  }, [clash]);

  // The dock lives on the hero desktop (it scrolls away with it), so it is always
  // over this wallpaper: its ink and tint follow the wallpaper's tone while the hero is mounted.
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-wall-dock", "");
    return () => html.removeAttribute("data-wall-dock");
  }, []);

  useLayoutEffect(() => {
    const html = document.documentElement;
    // Round 18: usually already set in the switch frame (sceneVars.ts): writing the same value
    // again would invalidate style a second time.
    if (html.dataset.wallTone !== wallTone) html.dataset.wallTone = wallTone;
    if (html.dataset.wallVeil !== veil) html.dataset.wallVeil = veil;
  }, [wallTone, veil]);
  // Removed when the hero goes, not between two values (a remove and re-add invalidated style twice).
  useEffect(
    () => () => {
      delete document.documentElement.dataset.wallTone;
      delete document.documentElement.dataset.wallVeil;
    },
    [],
  );

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0" aria-hidden>
      {layers.map((l) => (
        <div key={l.src} className={`hero-custom-wall absolute inset-0 ${l.out ? "is-out" : ""} ${l.instant ? "is-instant" : ""}`} style={{ backgroundImage: `url("${l.src}")` }} />
      ))}
    </div>
  );
}
