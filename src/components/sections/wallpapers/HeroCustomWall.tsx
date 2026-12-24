"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { NIGHT_DESKTOP_WALL, prepareWallpaper, useHeroKnown, useHeroPick, useNightPair, nightPairSrc } from "@/lib/customWallpaper";
import { engine } from "@/lib/glass/engine";
import { cssCrossfadeFill, scrimPeak } from "@/lib/glass/cssXfade";
import { inkMoment, layerFade, paintedSceneStore, settleInk } from "@/lib/wallInk";
import { useScene } from "@/lib/state";
import { measureSoon, prepareLegibility, sceneFallbackGrid, sceneWallSrc, setLegibilityWall, wallKey } from "@/lib/heroLegibility";
import { toneForInk, writeTones } from "@/lib/tone";
import { ALL_SCENES, DESKTOP, SCENES } from "@/lib/scenes";
import { heroCrop, subscribeViewport } from "@/lib/wallImages";
import { booted } from "@/lib/bootPick";

type Layer = { src: string; out?: boolean; instant?: boolean; tone?: "dark" | "light"; quick?: boolean };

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
 * It also gives the desktop the wallpaper's tone behind the Island and the dock zone the tone
 * behind the dock (round 25: lib/tone.ts, the one writer, at the moment the wallpaper is more
 * than half painted; docs/tone.md), so text on the glass stays readable: light ink on a dark
 * wallpaper, dark on a light one. And <html> with how busy the strip behind the dock is
 * (data-wall-veil), for the dock's tint.
 */
export function HeroCustomWall() {
  const { scene, reduced } = useScene();
  // The visitor's pick, else (round 17) the Desktop's night pair on a dark system.
  const pick = useHeroPick(scene.id);
  // Round 18: the night pair is on screen from the first paint (the hero's <picture> picks it by
  // media query), decoded here or not; and until the store has read the saved picks and the
  // scheme, the first-paint values (heroBoot.ts) stand: nothing below writes them over.
  const night = useNightPair(scene.id);
  const known = useHeroKnown();
  // First paint (24 Dec): the file the head script already put on screen for a saved Desktop pick
  // (heroBoot.ts). Taken over as it is: no fade, no scrim, its ink at once (it is already written).
  const bootSrc = scene.id === "desktop" ? (booted()?.src ?? null) : null;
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
    // Round 24b: a change of tone crossfades in 250 ms (.is-quick), the ink with it.
    setLayers((prev) => {
      const showing = prev.filter((l) => !l.out).at(-1)?.tone ?? scene.wallTone;
      // Round 25b: the night pair leaves at once: the Desktop's own layer under it (HeroSceneWall)
      // is the same night picture, and the next Scene fades in over that. Fading it out as well
      // left three quarters of the night on screen at the new wallpaper's half (and its ink).
      const night = nightPairSrc();
      if (!cur) return prev.filter((l) => l.src !== night).map((l) => ({ ...l, out: true, quick: (l.tone ?? showing) !== scene.wallTone }));
      const tone = pick?.tone;
      // KD (load scrim): the night pair arriving with no pick showing is the picture already on
      // screen (the Desktop's own layer under it shows the same night wallpaper from the first
      // paint), so nothing changes: it lands at once, with no fade and no crossfade scrim. It was
      // taken for a change of tone (the Desktop's day tone against the night's), and the scrim
      // dimmed the whole hero by about a third, 0.7 s into every load on a dark system.
      // Only while the Scene is the one already on screen (its decode finishing after load): after a
      // switch back to the Desktop its own layer is still fading in under this one, and the night
      // pair fades with it as before.
      if (pick?.system && cur === night && shownFor === scene.id && !prev.some((l) => !l.out)) return [{ src: cur, tone, instant: true }];
      if (cur === bootSrc && !prev.some((l) => !l.out)) return [{ src: cur, tone, instant: true }];
      return [...prev.filter((l) => l.src !== cur && !l.out), { src: cur, tone, quick: !!tone && tone !== showing }];
    });
  }
  useEffect(() => {
    if (layers.length < 2 && !layers.some((l) => l.out)) return;
    const t = window.setTimeout(() => setLayers((prev) => prev.filter((l) => !l.out && l.src === shown)), reduced ? 0 : FADE_MS + 40);
    return () => window.clearTimeout(t);
  }, [layers, shown, reduced]);
  // Round 25c: a pick's crossfade gives the CSS glass the WebGL glass's mid-crossfade fill, on the
  // layer's own duration and curve (globals.css .hero-custom-wall; lib/glass/cssXfade.ts).
  const fadeFor = useRef<string | null | undefined>(undefined);
  useLayoutEffect(() => {
    const was = fadeFor.current;
    fadeFor.current = shown;
    if (was === undefined || was === shown || reduced) return;
    if (layers.find((l) => l.src === shown && !l.out)?.instant) return;
    const quick = layers.some((l) => l.quick && (l.out || l.src === shown));
    cssCrossfadeFill(quick ? 250 : FADE_MS, quick ? [0.45, 0, 0.55, 1] : [0.2, 0.8, 0.2, 1], scrimPeak(quick, false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the moment the shown pick changes
  }, [shown]);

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
  // The booted pick is on screen from the first frame (the canvas stays hidden until it draws it).
  const shownUser = pick && !pick.system && (glWall === null || pick.src === bootSrc ? pick.ready : glWall === `custom:${pick.src}`) ? pick : null;
  // Round 18: a pick (or going back to the Scene's own) crossfades over 400ms. The ink follows
  // the wallpaper that is more than half on screen: it changes in the frame the layer passes
  // 50% opacity, not at the fade's start, so new ink never sits on the old wallpaper. Round
  // 18b: that fade runs on the main thread (globals.css, --wp-o), in the same frames as the
  // text, so a busy main thread holds both. With WebGL the canvas crossfades instead: halfway
  // by the clock. On a Scene switch the ink still changes in the switch frame (round 16), and
  // at once with reduced motion.
  const [late, setLate] = useState({ scene: scene.id as string, pick: shownUser });
  if (late.scene !== scene.id || ((reduced || (!!shownUser && shownUser.src === bootSrc)) && late.pick?.src !== shownUser?.src)) setLate({ scene: scene.id, pick: shownUser });
  const inkUser = late.scene === scene.id ? late.pick : shownUser;
  const layerEls = useRef(new Map<string, HTMLDivElement>());
  // A layout effect: watching from the commit that mounts the layer, before its fade can run.
  useLayoutEffect(() => {
    if (late.pick?.src === shownUser?.src) return;
    // In the frame it happens: the attributes below are written in this same commit.
    const go = () => {
      // The ink's attributes are written here, in the frame that paints the wallpaper past
      // half (the engine's or the fade's own frame), not when React's commit gets to them;
      // the commit below writes the same values.
      const target = shownUser ?? night;
      writeTones({ desk: target?.topTone ?? target?.tone ?? toneForInk(scene.ink), dock: target?.tone ?? scene.wallTone });
      setLegibilityWall(target ? (target.wall ? wallKey(target.wall) : target.thumb || target.src) : sceneWallSrc(scene), target ? null : sceneFallbackGrid(scene));
      flushSync(() => setLate({ scene: scene.id, pick: shownUser }));
    };
    // Round 24b (owner): with WebGL, from the frame the canvas paints the new wallpaper past its
    // ink moment (engine.whenPainted), not on a timer: a slow upload or a busy frame delays both.
    if (glWall !== null) {
      const leaving = late.pick ? `custom:${late.pick.src}` : null;
      return engine.whenPainted(() => (shownUser ? engine.shownWall === `custom:${shownUser.src}` : engine.shownWall !== leaving), go);
    }
    // The layer whose fade decides: the pick fading in, or the last pick fading out.
    const key = shownUser ? shownUser.src : (late.pick?.src ?? "");
    const t0 = performance.now();
    // Round 25d: the canvas does not show itself for the first time until this ink is written:
    // it would put the pick on screen whole while the ink still follows this layer's fade.
    const letReveal = engine.holdReveal();
    let raf = 0;
    let anim: Animation | null = null;
    // Unknown until a second frame: strict (half, no crossfade) until frames prove smooth.
    let last = -Infinity;
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      const el = layerEls.current.get(key);
      // The fade is a main-thread animation on the Scene curve: its own clock says how much
      // of the new wallpaper this frame paints (no style reads after the first look). The ink
      // starts a little before half (inkStartMs), so the text is halfway when the wallpaper is.
      if (el) anim ??= el.getAnimations().at(-1) ?? null;
      // Fading out (back to the Scene's own), the new wallpaper's share is the fade's progress too.
      const m = el ? inkMoment(layerFade(el, anim), dt) : null;
      if (m || performance.now() - t0 > FADE_MS * 3) {
        go();
        letReveal();
      } else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      letReveal();
    };
  }, [scene.id, shownUser, late, glWall, night, scene]);
  // A visitor's pick still decoding sits over the Scene's own: on a dark system, the night pair.
  const livePick = inkUser ?? night;
  // Round 24b (owner): during a Scene switch the ink outputs below (legibility, the desktop's
  // ink, the dock's tone) stay on the Scene whose wallpaper is painted more than half
  // (lib/wallInk.ts), and move to the new one when it is.
  // Round 25: before the first switch is painted, the Scene the page opened on (not the one in
  // state: on the first switch that one changes at the commit, long before its wallpaper is on
  // screen, and its tones landed on the old wallpaper).
  const [opened] = useState(scene.id);
  const painted = useSyncExternalStore(paintedSceneStore.subscribe, paintedSceneStore.get, paintedSceneStore.server) ?? opened;
  const [held, setHeld] = useState({ scene, pick: livePick });
  const settled = painted === scene.id;
  if (settled && (held.scene !== scene || held.pick !== livePick)) setHeld({ scene, pick: livePick });
  const inkScene = settled ? scene : held.scene;
  const shownPick = settled ? livePick : held.pick;
  // The desktop (Island, widgets) follows the picked wallpaper's tone behind the Island.
  const topTone = shownPick?.topTone ?? shownPick?.tone;
  const ink = topTone ? (topTone === "dark" ? "light" : "dark") : null;
  // The dock follows the tone behind it (the bottom centre strip): the pick's, or
  // the Scene's own wallpaper's. Round 9: data-wall-tone and data-wall-veil on <html>,
  // read by CSS only (globals.css, "Round 9 (tone)"), so nothing re-renders for it.
  const wallTone = shownPick?.tone ?? inkScene.wallTone;
  const veil = (shownPick ? shownPick.veil : inkScene.wallVeil) ?? "near";
  // How much tint the desktop's glass (the Island) needs over what's behind it.
  const topVeil = (shownPick ? shownPick.topVeil : inkScene.topVeil) ?? "near";

  useLayoutEffect(() => {
    const desk = ref.current?.parentElement;
    if (!desk || !known) return;
    // Round 25: the desktop's tone (the "desk" group; the nav follows it until its own patch is measured).
    writeTones({ desk: topTone ?? toneForInk(inkScene.ink) });
    if (desk.dataset.wallTopVeil !== topVeil) desk.dataset.wallTopVeil = topVeil;
    // The WebGL glass on the desktop (the Island) takes a tint for that ink and level too.
    engine.setDeskTint(ink, topVeil);
  }, [ink, topTone, inkScene, topVeil, known]);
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
    if (!crops || !known) return;
    setLegibilityWall(shownPick ? (shownPick.wall ? wallKey(shownPick.wall) : shownPick.thumb || shownPick.src) : sceneWallSrc(inkScene), shownPick ? null : sceneFallbackGrid(inkScene));
  }, [shownPick, inkScene, crops, known]);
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


  // The dock lives on the hero desktop (it scrolls away with it), so it is always
  // over this wallpaper: its ink and tint follow the wallpaper's tone while the hero is mounted.
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-wall-dock", "");
    return () => html.removeAttribute("data-wall-dock");
  }, []);

  useLayoutEffect(() => {
    if (!known) return;
    const html = document.documentElement;
    // Round 18: usually already set in the switch frame (sceneVars.ts): writing the same value
    // again would invalidate style a second time (the writer skips an unchanged tone).
    writeTones({ dock: wallTone });
    if (html.dataset.wallVeil !== veil) html.dataset.wallVeil = veil;
  }, [wallTone, veil, known]);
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
        <div key={l.src} className={`hero-custom-wall absolute inset-0 ${l.out ? "is-out" : ""} ${l.instant ? "is-instant" : ""} ${l.quick ? "is-quick" : ""}`} style={{ backgroundImage: `url("${l.src}")` }} onAnimationEnd={l.out ? undefined : () => settleInk(scene.id)} ref={(el) => void (el ? layerEls.current.set(l.src, el) : layerEls.current.delete(l.src))} />
      ))}
    </div>
  );
}
